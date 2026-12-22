const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");

router.post("/login", authController.loginwithEmail);
router.post("/google", authController.loginwithGoogle);

module.exports = router;
