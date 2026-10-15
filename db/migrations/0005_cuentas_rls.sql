-- RLS de las cuentas (Fase 3). Cada cliente autenticado solo ve SUS filas.
-- El servidor se conecta como propietario y aplica el mismo filtro en sus consultas; estas políticas
-- son la segunda barrera si algún día se consulta con la clave pública (anon/authenticated).
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "consents" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "addresses" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "orders" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "order_items" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "order_events" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "wishlist_items" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "profiles", "addresses", "wishlist_items" TO authenticated;
--> statement-breakpoint
-- Consentimientos: se pueden leer y añadir, nunca editar ni borrar (es un registro).
GRANT SELECT, INSERT ON "consents" TO authenticated;
--> statement-breakpoint
-- Pedidos: solo lectura. Los crea y actualiza el servidor (checkout, webhooks, admin).
GRANT SELECT ON "orders", "order_items", "order_events" TO authenticated;
--> statement-breakpoint
CREATE POLICY "profiles_propios" ON "profiles" FOR ALL TO authenticated
  USING ("user_id" = auth.uid())
  WITH CHECK ("user_id" = auth.uid());
--> statement-breakpoint
CREATE POLICY "consents_leer_propios" ON "consents" FOR SELECT TO authenticated
  USING ("user_id" = auth.uid());
--> statement-breakpoint
CREATE POLICY "consents_crear_propios" ON "consents" FOR INSERT TO authenticated
  WITH CHECK ("user_id" = auth.uid());
--> statement-breakpoint
CREATE POLICY "addresses_propias" ON "addresses" FOR ALL TO authenticated
  USING ("user_id" = auth.uid())
  WITH CHECK ("user_id" = auth.uid());
--> statement-breakpoint
CREATE POLICY "wishlist_propia" ON "wishlist_items" FOR ALL TO authenticated
  USING ("user_id" = auth.uid())
  WITH CHECK ("user_id" = auth.uid());
--> statement-breakpoint
CREATE POLICY "orders_propios" ON "orders" FOR SELECT TO authenticated
  USING ("user_id" = auth.uid());
--> statement-breakpoint
CREATE POLICY "order_items_propios" ON "order_items" FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM "orders" o WHERE o."id" = "order_items"."order_id" AND o."user_id" = auth.uid()));
--> statement-breakpoint
CREATE POLICY "order_events_propios" ON "order_events" FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM "orders" o WHERE o."id" = "order_events"."order_id" AND o."user_id" = auth.uid()));
