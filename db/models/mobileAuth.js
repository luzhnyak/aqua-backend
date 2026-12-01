const { Schema, model } = require("mongoose");
const mobileAuthSchema = new Schema({
  kind: { type: String, enum: ["oauth", "exchange"], required: true },
  key: { type: String, required: true, unique: true },
  clientState: { type: String, required: true },
  challenge: { type: String, required: true },
  redirectUri: { type: String, required: true },
  profile: {
    email: String,
    name: String,
    picture: String,
    verified_email: Boolean,
  },
  expiresAt: { type: Date, required: true },
}, { versionKey: false });
// Mongo cleanup is asynchronous; every lookup also checks expiresAt explicitly.
mobileAuthSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
module.exports = model("mobileAuth", mobileAuthSchema);
