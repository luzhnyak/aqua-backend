const { serverConfig } = require("../configs");

const mobileBase = () => {
  const base = serverConfig.mobileAppUrl;
  if (!/^[a-z][a-z0-9+.-]*:\/\/$/i.test(base) || /^(https?|file|javascript|data):/i.test(base)) {
    throw new Error("MOBILE_APP_URL must be an application scheme such as myapp://");
  }
  return base;
};

const emailLink = (path, token, client) => client === "mobile"
  ? `${mobileBase()}${path}/${encodeURIComponent(token)}`
  : `${serverConfig.frontEndUrl}/${path}/${token}`;

module.exports = { mobileBase, emailLink };
