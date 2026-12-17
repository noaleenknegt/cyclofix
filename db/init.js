const fs = require("fs");
const path = require("path");
const pool = require("./pool");

async function initDatabase() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");

  try {
    await pool.query(sql);
    console.log("Base de données initialisée avec succès (tables et comptes d'exemple créés).");
  } catch (err) {
    console.error("Erreur lors de l'initialisation de la base de données :", err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initDatabase();
