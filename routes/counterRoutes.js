const express = require("express");
const counterController = require("../controllers/counterController");
const { requireCounterKey } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/code-reinitialisation", requireCounterKey, counterController.getResetCodeByEmail);

module.exports = router;
