const crypto = require("crypto");
const axios = require("axios");
const MobileAuth = require("../models/mobileAuth");
const users = require("./userServices");
const { HttpError } = require("../../helpers");
const { mobileBase } = require("../../helpers/clientLinks");
const { startSchema, exchangeSchema, callbackSchema } = require("../../schemas/mobileAuthSchema");

const opaque = () => crypto.randomBytes(32).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const hash = value => crypto.createHash("sha256").update(value).digest("hex");
const challengeFor = value => crypto.createHash("sha256").update(value).digest("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const validate = (schema, input) => {
  const { error, value } = schema.validate(input);
  if (error) throw HttpError(400, "Invalid mobile authentication request");
  return value;
};
const allowRedirect = uri => {
  if (uri !== `${mobileBase()}auth`) throw HttpError(400, "Invalid mobile redirect URI");
};
const googleCallback = () => `${process.env.BASE_URL}/auth/mobile/google-redirect`;
const deepLink = (record, params) => `${record.redirectUri}?${new URLSearchParams({ ...params, state: record.clientState })}`;

exports.start = async input => {
  const data = validate(startSchema, input);
  allowRedirect(data.redirect_uri);
  const state = opaque();
  await MobileAuth.create({
    kind: "oauth", key: hash(state), clientState: data.state,
    challenge: data.code_challenge, redirectUri: data.redirect_uri,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });
  const query = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: googleCallback(),
    scope: "https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile",
    response_type: "code", state, prompt: "consent",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${query}`;
};

exports.callback = async input => {
  const data = validate(callbackSchema, input);
  const record = await MobileAuth.findOneAndDelete({ kind: "oauth", key: hash(data.state), expiresAt: { $gt: new Date() } });
  // Never redirect an unbound or expired request using untrusted callback parameters.
  if (!record) throw HttpError(400, "Invalid or expired mobile authentication state");
  allowRedirect(record.redirectUri);
  if (data.error || !data.code) {
    return deepLink(record, { error: data.error === "access_denied" ? "access_denied" : "authentication_failed" });
  }
  try {
    const tokenData = await axios({
      url: "https://oauth2.googleapis.com/token", method: "post", timeout: 10000,
      data: { client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, redirect_uri: googleCallback(), grant_type: "authorization_code", code: data.code },
    });
    const { data: profile } = await axios({
      url: "https://www.googleapis.com/oauth2/v2/userinfo", method: "get", timeout: 10000,
      headers: { Authorization: `Bearer ${tokenData.data.access_token}` },
    });
    if (profile.verified_email !== true || typeof profile.email !== "string") throw HttpError(400, "Google email is not verified");
    const code = opaque();
    await MobileAuth.create({
      kind: "exchange", key: hash(code), clientState: record.clientState,
      challenge: record.challenge, redirectUri: record.redirectUri,
      profile: { email: profile.email, name: profile.name, picture: profile.picture, verified_email: true },
      expiresAt: new Date(Date.now() + 60 * 1000),
    });
    return deepLink(record, { code });
  } catch (error) {
    return deepLink(record, { error: "authentication_failed" });
  }
};

exports.exchange = async input => {
  const data = validate(exchangeSchema, input);
  allowRedirect(data.redirect_uri);
  // One atomic operation binds all credentials and prevents concurrent/replayed exchanges.
  const record = await MobileAuth.findOneAndDelete({
    kind: "exchange", key: hash(data.code), challenge: challengeFor(data.code_verifier),
    redirectUri: data.redirect_uri, expiresAt: { $gt: new Date() },
  });
  if (!record) throw HttpError(400, "Invalid or expired mobile authentication code");
  return users.authGoogle(record.profile);
};
