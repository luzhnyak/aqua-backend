const Joi = require("joi");
const opaque = Joi.string().pattern(/^[A-Za-z0-9_-]{43}$/).required();
exports.startSchema = Joi.object({
  state: Joi.string().pattern(/^[A-Za-z0-9_-]{16,256}$/).required(),
  code_challenge: opaque,
  redirect_uri: Joi.string().max(256).required(),
});
exports.exchangeSchema = Joi.object({
  code: opaque,
  code_verifier: Joi.string().pattern(/^[A-Za-z0-9._~-]{43,128}$/).required(),
  redirect_uri: Joi.string().max(256).required(),
});
exports.callbackSchema = Joi.object({
  state: opaque,
  code: Joi.string().max(4096),
  error: Joi.string().max(256),
}).unknown(true);
