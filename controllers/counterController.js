const resetCodeService = require("../services/resetCodeService");
const { isValidEmail, normalizeEmail } = require("../services/validationService");

async function getResetCodeByEmail(req, res, next) {
  try {
    const rawEmail = typeof req.query.email === "string" ? req.query.email.trim() : "";

    if (!rawEmail || !isValidEmail(rawEmail)) {
      return res.status(400).json({
        error: "Veuillez fournir une adresse email valide dans le paramètre 'email'.",
      });
    }

    const activeCode = await resetCodeService.getActiveCodeForCounter(
      normalizeEmail(rawEmail)
    );

    if (!activeCode) {
      return res.status(404).json({
        error: "Aucun code de réinitialisation actif pour cet email.",
      });
    }

    const expiresAtDate = new Date(activeCode.expiresAt);
    const expiresAtLocal = new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "short",
      timeStyle: "medium",
      timeZone: "Europe/Paris",
    }).format(expiresAtDate);

    return res.status(200).json({
      email: activeCode.email,
      code: activeCode.code,
      expiresAt: expiresAtDate.toISOString(),
      expiresAtLocal,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getResetCodeByEmail,
};
