-- Admin (Fase 6): rol admin con RLS. El servidor ya comprueba el rol (lib/admin/guard.ts); estas
-- políticas son la segunda barrera si algún día se consulta con la clave pública + sesión.

-- ¿El usuario de la sesión es del equipo? SECURITY DEFINER: puede leer "staff" aunque RLS lo oculte.
CREATE OR REPLACE FUNCTION public.es_admin() RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS
  'SELECT EXISTS (SELECT 1 FROM staff WHERE user_id = auth.uid() AND role = ''admin'')';
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.es_admin() TO anon, authenticated;
--> statement-breakpoint
ALTER TABLE "staff" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "store_settings" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "admin_audit" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
-- Ajustes de la tienda: públicos para leer (umbral de envío gratis); solo admins los cambian.
GRANT SELECT ON "store_settings" TO anon, authenticated;
--> statement-breakpoint
CREATE POLICY "store_settings_lectura" ON "store_settings" FOR SELECT TO anon, authenticated USING (true);
--> statement-breakpoint
-- Equipo: cada quien ve su fila; los admins ven y gestionan todas.
GRANT SELECT, INSERT, UPDATE, DELETE ON "staff" TO authenticated;
--> statement-breakpoint
CREATE POLICY "staff_propio" ON "staff" FOR SELECT TO authenticated USING ("user_id" = auth.uid());
--> statement-breakpoint
CREATE POLICY "staff_admin" ON "staff" FOR ALL TO authenticated USING (es_admin()) WITH CHECK (es_admin());
--> statement-breakpoint
-- Auditoría: solo admins leen y añaden; nadie edita ni borra.
GRANT SELECT, INSERT ON "admin_audit" TO authenticated;
--> statement-breakpoint
CREATE POLICY "admin_audit_leer" ON "admin_audit" FOR SELECT TO authenticated USING (es_admin());
--> statement-breakpoint
CREATE POLICY "admin_audit_crear" ON "admin_audit" FOR INSERT TO authenticated WITH CHECK (es_admin() AND "admin_id" = auth.uid());
--> statement-breakpoint
-- Tablas que el admin gestiona por completo.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'brands', 'categories', 'products', 'product_variants', 'product_images', 'perfume_details',
    'product_looks', 'coupons', 'shipping_rates', 'store_settings', 'loyalty_settings',
    'orders', 'order_items', 'order_events'
  ] LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO authenticated', t);
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR ALL TO authenticated USING (es_admin()) WITH CHECK (es_admin())',
      t || '_admin', t
    );
  END LOOP;
  -- Datos de clientes: el admin los lee (fichas, pedidos, puntos) pero no los reescribe desde fuera.
  FOREACH t IN ARRAY ARRAY['profiles', 'addresses', 'consents', 'loyalty_members', 'loyalty_ledger', 'payment_events'] LOOP
    EXECUTE format('GRANT SELECT ON %I TO authenticated', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO authenticated USING (es_admin())', t || '_admin_lectura', t);
  END LOOP;
END
$$;
--> statement-breakpoint
-- Ajustes manuales de puntos: el admin solo puede INSERTAR movimientos de tipo "ajuste" y firmados por él.
GRANT INSERT ON "loyalty_ledger" TO authenticated;
--> statement-breakpoint
CREATE POLICY "loyalty_ledger_ajuste_admin" ON "loyalty_ledger" FOR INSERT TO authenticated
  WITH CHECK (es_admin() AND "type" = 'ajuste' AND "created_by" = auth.uid());
--> statement-breakpoint
INSERT INTO "store_settings" ("key", "value") VALUES ('tienda', '{"freeShippingFromCop": 250000}'::jsonb)
ON CONFLICT ("key") DO NOTHING;
