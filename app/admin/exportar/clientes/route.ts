import { audit } from "@/lib/admin/audit";
import { listCustomers, toCsv } from "@/lib/admin/data";
import { assertAdmin } from "@/lib/admin/guard";

/** Clientes en CSV. Datos personales: solo admins, y la descarga queda en la auditoría. */
export async function GET() {
  let admin;
  try {
    admin = await assertAdmin();
  } catch {
    return new Response("No autorizado", { status: 403 });
  }
  const rows = await listCustomers();
  await audit(admin.id, "exportar", "clientes", null, { filas: rows.length });
  const csv = toCsv(
    ["Nombre", "Correo", "Celular", "Socio", "Nivel", "Pedidos", "Compras COP", "Cliente desde"],
    rows.map((c) => [
      c.name,
      c.email,
      c.phone,
      c.memberNumber,
      c.tier,
      c.orders,
      c.spentCop,
      c.createdAt.toLocaleDateString("es-CO", { timeZone: "America/Bogota" }),
    ]),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="outspace-clientes-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
