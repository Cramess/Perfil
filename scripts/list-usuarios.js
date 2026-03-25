
const { pool } = require("../lib/db");

function formatRow(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    rol: row.rol,
    created_at:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

async function main() {
  const { rows } = await pool.query(
    "SELECT id, nombre, email, rol, created_at FROM usuarios ORDER BY id ASC"
  );
  console.log("PostgreSQL: conexión OK · tabla public.usuarios\n");
  if (rows.length === 0) {
    console.log("No hay usuarios todavía. Crea registros en http://localhost:3000/usuarios.html\n");
  } else {
    console.table(rows.map(formatRow));
    console.log(`Total: ${rows.length} usuario(s).\n`);
  }
  await pool.end();
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
