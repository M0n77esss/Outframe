import { ORDER_STATUS } from "@/lib/account/format";
import { audit } from "@/lib/admin/audit";
import { listAdminOrders, toCsv } from "@/lib/admin/data";
import { assertAdmin } from "@/lib/admin/guard";
import { adminOrderFiltersSchema, paramsOf } from "@/lib/security/params";

/** Pedidos en CSV (Excel en español: ";" y UTF-8). Respeta los filtros de la lista. */
export async function GET(request: Request) {
  let admin;
  try {
    admin = await assertAdmin();
  } catch {
    return new Response("No autorizado", { status: 403 });
  }
  const f = adminOrderFiltersSchema.safeParse(paramsOf(request.url));
  if (!f.success) return new Response("Filtros inválidos", { status: 400 });
  const rows = await listAdminOrders(
    { status: f.data.estado, q: f.data.q, from: f.data.desde, to: f.data.hasta },
    10_000,
  );
  await audit(admin.id, "exportar", "pedidos", null, { filas: rows.length });
  const fmt = (d: Date | null) =>
    d ? d.toLocaleString("es-CO", { timeZone: "America/Bogota" }) : "";
  const csv = toCsv(
    [
      "Pedido",
      "Fecha",
      "Pagado",
      "Estado",
      "Cliente",
      "Correo",
      "Ciudad",
      "Unidades",
      "Total COP",
      "Pasarela",
      "Prueba",
    ],
    rows.map((o) => [
      o.number,
      fmt(o.createdAt),
      fmt(o.paidAt),
      ORDER_STATUS[o.status].label,
      o.customerName,
      o.email,
      o.city,
      o.items,
      o.totalCop,
      o.provider,
      o.isTest ? "sí" : "no",
    ]),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="outspace-pedidos-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
