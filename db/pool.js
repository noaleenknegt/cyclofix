require("dotenv").config({ quiet: true });
const { Pool } = require("pg");

const pool = new Pool();

module.exports = pool;
