const express = require("express");
const { googleAuth, googleRedirect } = require("../../controllers/google");

const mobile = require("../../controllers/mobileAuth");
const { validateBody } = require("../../middlewares");
const { exchangeSchema } = require("../../schemas/mobileAuthSchema");

const router = express.Router();
router.get("/mobile/google", mobile.start);
router.get("/mobile/google-redirect", mobile.callback);
router.post("/mobile/exchange", validateBody.checkCreate(exchangeSchema), mobile.exchange);

router.get("/google", googleAuth);

router.get("/google-redirect", googleRedirect);

module.exports = router;
