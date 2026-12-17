const express = require("express");
const authController = require("../controllers/authController");
const accountController = require("../controllers/accountController");
const {
  requireAuth,
  redirectIfAuthenticated,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", authController.showHome);

router.get("/inscription", redirectIfAuthenticated, authController.showRegister);
router.post("/inscription", redirectIfAuthenticated, authController.handleRegister);

router.get("/connexion", redirectIfAuthenticated, authController.showLogin);
router.post("/connexion", redirectIfAuthenticated, authController.handleLogin);
router.post("/deconnexion", authController.handleLogout);

router.get("/compte", requireAuth, accountController.showAccount);
router.get("/compte/mot-de-passe", requireAuth, accountController.showChangePassword);
router.post("/compte/mot-de-passe", requireAuth, accountController.handleChangePassword);

router.get("/mot-de-passe-oublie", authController.showForgotPassword);
router.post("/mot-de-passe-oublie", authController.handleForgotPassword);
router.get("/mot-de-passe-oublie/reinitialiser", authController.showResetPassword);
router.post("/mot-de-passe-oublie/reinitialiser", authController.handleResetPassword);

module.exports = router;
