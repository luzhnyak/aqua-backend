/* eslint-env jest */
const crypto = require("crypto");
jest.mock("../db/models/mobileAuth", () => ({ create: jest.fn(), findOneAndDelete: jest.fn() }));
jest.mock("axios", () => jest.fn());
jest.mock("../db/services/userServices", () => ({ authGoogle: jest.fn() }));
const records = require("../db/models/mobileAuth");
const axios = require("axios");
const users = require("../db/services/userServices");
const service = require("../db/services/mobileAuthServices");
const verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk";
const challenge = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
const input = { state: "client-state-123456", code_challenge: challenge, redirect_uri: "myapp://auth" };
let rows;
beforeEach(() => {
  jest.clearAllMocks();
  process.env.BASE_URL = "https://api.example.test";
  rows = [];
  records.create.mockImplementation(async row => { rows.push(row); return row; });
  records.findOneAndDelete.mockImplementation(async query => {
    const index = rows.findIndex(row => Object.entries(query).every(([key, value]) => key === "expiresAt" ? row.expiresAt > value.$gt : row[key] === value));
    return index < 0 ? null : rows.splice(index, 1)[0];
  });
  users.authGoogle.mockResolvedValue({ token: "access", refreshToken: "refresh" });
  axios.mockImplementation(async options => options.url.includes("/token") ? { data: { access_token: "google-access" } } : { data: { email: "test@example.com", verified_email: true, name: "Tester" } });
});
async function flow() {
  const start = new URL(await service.start(input));
  const location = new URL(await service.callback({ state: start.searchParams.get("state"), code: "google-code" }));
  return { start, location, code: location.searchParams.get("code") };
}
test("PKCE exchange returns JSON tokens once and callback only exposes opaque code and original state", async () => {
  const { start, location, code } = await flow();
  expect(start.searchParams.get("redirect_uri")).toBe("https://api.example.test/auth/mobile/google-redirect");
  expect(start.searchParams.get("state")).not.toBe(input.state);
  expect(location.href.startsWith("myapp://auth?")).toBe(true);
  expect(location.searchParams.get("state")).toBe(input.state);
  expect(location.searchParams.has("token")).toBe(false);
  expect(rows[0].key).not.toBe(code);
  await expect(service.exchange({ code, code_verifier: verifier, redirect_uri: input.redirect_uri })).resolves.toEqual({ token: "access", refreshToken: "refresh" });
  await expect(service.exchange({ code, code_verifier: verifier, redirect_uri: input.redirect_uri })).rejects.toMatchObject({ status: 400 });
});
test("wrong verifier and redirect cannot consume a valid code", async () => {
  const { code } = await flow();
  await expect(service.exchange({ code, code_verifier: "x".repeat(43), redirect_uri: input.redirect_uri })).rejects.toMatchObject({ status: 400 });
  await expect(service.exchange({ code, code_verifier: verifier, redirect_uri: "myapp://auth/" })).rejects.toMatchObject({ status: 400 });
  await expect(service.exchange({ code, code_verifier: verifier, redirect_uri: input.redirect_uri })).resolves.toHaveProperty("token");
});
test("expired code is rejected even before TTL cleanup", async () => {
  const { code } = await flow();
  rows[0].expiresAt = new Date(Date.now() - 1);
  await expect(service.exchange({ code, code_verifier: verifier, redirect_uri: input.redirect_uri })).rejects.toMatchObject({ status: 400 });
});
test.each(["https://evil.test/auth", "myapp://auth?next=evil", "myapp://auth/", "myapp://evil", "myapp://auth#x"])("rejects redirect %s", async redirectUri => {
  await expect(service.start({ ...input, redirect_uri: redirectUri })).rejects.toMatchObject({ status: 400 });
});
test("invalid state, challenge and verifier fail before database access", async () => {
  await expect(service.start({ ...input, state: "short" })).rejects.toMatchObject({ status: 400 });
  await expect(service.start({ ...input, code_challenge: "plain" })).rejects.toMatchObject({ status: 400 });
  await expect(service.exchange({ code: "x".repeat(43), code_verifier: "short", redirect_uri: input.redirect_uri })).rejects.toMatchObject({ status: 400 });
  expect(rows).toHaveLength(0);
});
test("provider cancellation preserves client state and consumes OAuth state", async () => {
  const url = new URL(await service.start(input));
  const state = url.searchParams.get("state");
  const result = new URL(await service.callback({ state, error: "access_denied" }));
  expect(result.searchParams.get("error")).toBe("access_denied");
  expect(result.searchParams.get("state")).toBe(input.state);
  await expect(service.callback({ state, code: "replay" })).rejects.toMatchObject({ status: 400 });
});
test("Google errors and unverified email produce safe callback errors without issuing sessions", async () => {
  const start = new URL(await service.start(input));
  axios.mockRejectedValueOnce(new Error("secret internal details"));
  const result = new URL(await service.callback({ state: start.searchParams.get("state"), code: "google" }));
  expect(result.searchParams.get("error")).toBe("authentication_failed");
  expect(result.searchParams.get("state")).toBe(input.state);
  expect(result.href).not.toContain("secret");
  const next = new URL(await service.start(input));
  axios.mockResolvedValueOnce({ data: { access_token: "google" } }).mockResolvedValueOnce({ data: { email: "test@example.com", verified_email: false } });
  expect(new URL(await service.callback({ state: next.searchParams.get("state"), code: "google" })).searchParams.get("error")).toBe("authentication_failed");
  expect(users.authGoogle).not.toHaveBeenCalled();
});
test("parallel exchange has a single winner", async () => {
  const { code } = await flow();
  const results = await Promise.allSettled([1, 2].map(() => service.exchange({ code, code_verifier: verifier, redirect_uri: input.redirect_uri })));
  expect(results.map(item => item.status).sort()).toEqual(["fulfilled", "rejected"]);
});
test("exchange lookup binds hash, challenge, expiry and exact redirect atomically", async () => {
  const { code } = await flow();
  await service.exchange({ code, code_verifier: verifier, redirect_uri: input.redirect_uri });
  expect(records.findOneAndDelete).toHaveBeenLastCalledWith(expect.objectContaining({ kind: "exchange", key: crypto.createHash("sha256").update(code).digest("hex"), challenge, redirectUri: "myapp://auth", expiresAt: { $gt: expect.any(Date) } }));
});
test("unknown and expired OAuth state never redirect or reach Google", async () => {
  await expect(service.callback({ state: "x".repeat(43), code: "unbound" })).rejects.toMatchObject({ status: 400 });
  const start = new URL(await service.start(input));
  rows[0].expiresAt = new Date(Date.now() - 1);
  await expect(service.callback({ state: start.searchParams.get("state"), code: "expired" })).rejects.toMatchObject({ status: 400 });
  expect(axios).not.toHaveBeenCalled();
});
test("array-valued OAuth input and empty body are rejected", async () => {
  await expect(service.start({ ...input, state: [input.state, input.state] })).rejects.toMatchObject({ status: 400 });
  await expect(service.exchange({})).rejects.toMatchObject({ status: 400 });
});
