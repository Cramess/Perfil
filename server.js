const path = require("path");
const express = require("express");
const cors = require("cors");
const { pool, ensureSchema } = require("./lib/db");

const app = express();
const PORT = process.env.PORT || 3000;

const rowToUser = (row) => ({
  id: row.id,
  nombre: row.nombre,
  email: row.email,
  rol: row.rol,
  created_at:
    row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/usuarios", async (_req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, nombre, email, rol, created_at FROM usuarios ORDER BY id ASC"
    );
    res.json(rows.map(rowToUser));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error al listar usuarios" });
  }
});

app.get("/api/usuarios/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "ID inválido" });
  }
  try {
    const { rows } = await pool.query(
      "SELECT id, nombre, email, rol, created_at FROM usuarios WHERE id = $1",
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: "Usuario no encontrado" });
    res.json(rowToUser(rows[0]));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Error al obtener usuario" });
  }
});

app.post("/api/usuarios", async (req, res) => {
  const { nombre, email, rol } = req.body || {};
  if (!nombre || !email) {
    return res.status(400).json({ error: "nombre y email son obligatorios" });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO usuarios (nombre, email, rol)
       VALUES ($1, $2, COALESCE(NULLIF(TRIM($3::text), ''), 'usuario'))
       RETURNING id, nombre, email, rol, created_at`,
      [String(nombre).trim(), String(email).trim(), rol != null ? String(rol).trim() : null]
    );
    res.status(201).json(rowToUser(rows[0]));
  } catch (e) {
    if (e && e.code === "23505") {
      return res.status(409).json({ error: "El email ya está registrado" });
    }
    console.error(e);
    res.status(500).json({ error: "No se pudo crear el usuario" });
  }
});

app.put("/api/usuarios/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "ID inválido" });
  }
  const { nombre, email, rol } = req.body || {};
  if (!nombre || !email) {
    return res.status(400).json({ error: "nombre y email son obligatorios" });
  }
  try {
    const rolVal =
      rol != null && String(rol).trim() !== "" ? String(rol).trim() : null;
    const { rows } = await pool.query(
      `UPDATE usuarios SET
         nombre = $1,
         email = $2,
         rol = COALESCE($3, rol)
       WHERE id = $4
       RETURNING id, nombre, email, rol, created_at`,
      [String(nombre).trim(), String(email).trim(), rolVal, id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }
    res.json(rowToUser(rows[0]));
  } catch (e) {
    if (e && e.code === "23505") {
      return res.status(409).json({ error: "El email ya está en uso" });
    }
    console.error(e);
    res.status(500).json({ error: "No se pudo actualizar" });
  }
});

app.delete("/api/usuarios/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: "ID inválido" });
  }
  try {
    const { rowCount } = await pool.query("DELETE FROM usuarios WHERE id = $1", [id]);
    if (rowCount === 0) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }
    res.status(204).send();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "No se pudo eliminar" });
  }
});

app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    return res.status(404).json({ error: "Ruta no encontrada" });
  }
  next();
});

ensureSchema()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Servidor en http://localhost:${PORT}`);
      console.log(`Perfil: http://localhost:${PORT}/`);
      console.log(`CRUD usuarios: http://localhost:${PORT}/usuarios.html`);
    });
  })
  .catch((err) => {
    console.error("No se pudo conectar a PostgreSQL o crear el esquema:", err.message);
    console.error(
      "Revisa .env: DATABASE_URL o PGHOST/PGUSER/PGPASSWORD/PGDATABASE (copia .env.example)."
    );
    process.exit(1);
  });
