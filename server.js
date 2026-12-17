require("dotenv").config({ quiet: true });

const path = require("path");
const express = require("express");
const session = require("express-session");
const connectPgSimple = require("connect-pg-simple");
const swaggerUi = require("swagger-ui-express");

const pool = require("./db/pool");
const swaggerSpec = require("./services/swaggerSpec");
const webRoutes = require("./routes/webRoutes");
const counterRoutes = require("./routes/counterRoutes");
const {
  SESSION_COOKIE_NAME,
  attachCurrentUser,
  verifySameOrigin,
} = require("./middleware/authMiddleware");

const REQUIRED_ENV_VARS = ["PGHOST", "PGDATABASE", "SESSION_SECRET", "CLE_COMPTOIR"];
for (const envName of REQUIRED_ENV_VARS) {
  if (!process.env[envName]) {
    console.error(
      `Erreur de configuration : la variable ${envName} est manquante dans le fichier .env.`
    );
    process.exit(1);
  }
}

const app = express();
const PgSession = connectPgSimple(session);
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

app.disable("x-powered-by");

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  res.set("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

app.use(express.static(path.join(__dirname, "public")));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use(
  "/api-docs",
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    customSiteTitle: "Cyclo'Fix — Documentation API & Comptoir",
    swaggerOptions: {
      persistAuthorization: false,
    },
  })
);

app.use(
  session({
    name: SESSION_COOKIE_NAME,
    secret: process.env.SESSION_SECRET,
    store: new PgSession({
      pool,
      tableName: "sessions",
      createTableIfMissing: false,
      disableTouch: true,
    }),
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: TWO_HOURS_MS,
    },
  })
);

app.use(verifySameOrigin);
app.use(attachCurrentUser);

app.use("/api/comptoir", counterRoutes);
app.use("/", webRoutes);

app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "Adresse introuvable." });
  }
  return res.status(404).render("erreur", {
    pageTitle: "Page introuvable — Cyclo'Fix",
    title: "Page introuvable (404)",
    message: "La page que vous cherchez n’existe pas ou a été déplacée.",
  });
});

app.use((err, req, res, _next) => {
  console.error("Erreur interne du serveur :", err);
  if (req.path.startsWith("/api/")) {
    return res.status(500).json({ error: "Une erreur interne est survenue." });
  }
  return res.status(500).render("erreur", {
    pageTitle: "Erreur serveur — Cyclo'Fix",
    title: "Une erreur est survenue",
    message:
      "Le service rencontre une difficulté temporaire. Veuillez réessayer dans quelques instants.",
  });
});

const PORT = Number(process.env.PORT) || 3000;

if (require.main === module) {
  app.listen(PORT, (err) => {
    if (err) {
      console.error(`Impossible de démarrer le serveur sur le port ${PORT} :`, err.message);
      process.exit(1);
    }
    console.log(`Serveur Cyclo'Fix démarré sur http://localhost:${PORT}`);
    console.log(`Documentation Swagger disponible sur http://localhost:${PORT}/api-docs`);
  });
}

module.exports = app;
