const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const parseConn = require("pg-connection-string");
const { Pool } = require("pg");

function connectionStringFromParts() {
  const user = encodeURIComponent(process.env.PGUSER || "postgres");
  const password = process.env.PGPASSWORD;
  const host = process.env.PGHOST || "localhost";
  const port = process.env.PGPORT || 5432;
  const database = encodeURIComponent(process.env.PGDATABASE || "perfil_app");
  if (password !== undefined && password !== "") {
    return `postgresql://${user}:${encodeURIComponent(password)}@${host}:${port}/${database}`;
  }
  return `postgresql://${user}@${host}:${port}/${database}`;
}

function buildPoolConfig() {
  const rawUrl = process.env.DATABASE_URL || connectionStringFromParts();
  const parsed = parseConn(rawUrl);
  if (
    (!parsed.password || parsed.password === "") &&
    process.env.PGPASSWORD !== undefined &&
    process.env.PGPASSWORD !== ""
  ) {
    parsed.password = String(process.env.PGPASSWORD);
  }
  const clientCfg = parseConn.toClientConfig(parsed);
  const useSsl =
    rawUrl &&
    !/localhost|127\.0\.0\.1/.test(rawUrl) &&
    process.env.PGSSLMODE !== "disable";
  return {
    ...clientCfg,
    ssl: useSsl ? { rejectUnauthorized: false } : clientCfg.ssl ?? false,
  };
}

const pool = new Pool(buildPoolConfig());

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id SERIAL PRIMARY KEY,
      nombre TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      rol TEXT NOT NULL DEFAULT 'usuario',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

module.exports = { pool, ensureSchema, buildPoolConfig };
