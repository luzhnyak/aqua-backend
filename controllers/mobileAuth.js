const { ctrlWrapper } = require("../helpers");
const mobileAuth = require("../db/services/mobileAuthServices");
exports.start = ctrlWrapper(async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.redirect(await mobileAuth.start(req.query));
});
exports.callback = ctrlWrapper(async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.set("Referrer-Policy", "no-referrer");
  res.redirect(await mobileAuth.callback(req.query));
});
exports.exchange = ctrlWrapper(async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json(await mobileAuth.exchange(req.body));
});
