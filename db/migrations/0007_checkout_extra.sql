-- Checkout (Fase 4): número legible de pedido, tarifas de envío iniciales y RLS de las tablas nuevas.

-- OUT-000123: secuencia propia (los números no se repiten aunque se borren pedidos de prueba).
CREATE SEQUENCE IF NOT EXISTS "order_number_seq" START WITH 1;
--> statement-breakpoint
-- Tarifas iniciales (ejemplo; se editan desde el admin en la Fase 6). Precios en COP enteros.
INSERT INTO "shipping_rates" ("zone", "label", "price_cop", "days_min", "days_max", "municipalities", "sort_order") VALUES
  ('medellin', 'Medellín y área metropolitana', 9900, 1, 2,
    '["05001","05088","05360","05266","05631","05380","05129","05212","05308","05079"]', 1),
  ('principales', 'Ciudades principales', 14900, 2, 4,
    '["11001","76001","08001","13001","68001","66001","17001","54001","73001","47001","50001","52001","41001","63001","23001","25754","08758","68276"]', 2),
  ('resto', 'Resto del país', 19900, 3, 7, '[]', 3)
ON CONFLICT ("zone") DO NOTHING;
--> statement-breakpoint
ALTER TABLE "shipping_rates" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "payment_events" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
-- Las tarifas son públicas (se muestran en la tienda); nadie de fuera las edita.
GRANT SELECT ON "shipping_rates" TO anon, authenticated;
--> statement-breakpoint
CREATE POLICY "shipping_rates_lectura" ON "shipping_rates" FOR SELECT TO anon, authenticated USING (true);
--> statement-breakpoint
-- payment_events: sin políticas. Solo el servidor (webhooks) escribe y lee.
REVOKE ALL ON "payment_events" FROM anon, authenticated;
