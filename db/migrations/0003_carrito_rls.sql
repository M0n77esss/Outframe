-- RLS del carrito y los cupones.
-- auth.uid() existe en Supabase. En Postgres local / PGlite se crea un equivalente que lee el
-- claim "sub" de request.jwt.claims, igual que el de Supabase (solo si no existe ya).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
    CREATE SCHEMA auth;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'auth' AND p.proname = 'uid'
  ) THEN
    EXECUTE $f$
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      'SELECT nullif(current_setting(''request.jwt.claims'', true)::json->>''sub'', '''')::uuid'
    $f$;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated;
  END IF;
END
$$;
--> statement-breakpoint
ALTER TABLE "coupons" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "carts" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "cart_items" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
-- Cupones: sin políticas para anon/authenticated. Solo el servidor los valida (nadie puede listarlos).
GRANT SELECT, INSERT, UPDATE, DELETE ON "carts", "cart_items" TO authenticated;
--> statement-breakpoint
-- Carrito: cada usuario autenticado solo ve y modifica el suyo.
CREATE POLICY "carts_propios" ON "carts" FOR ALL TO authenticated
  USING ("user_id" = auth.uid()::text)
  WITH CHECK ("user_id" = auth.uid()::text);
--> statement-breakpoint
CREATE POLICY "cart_items_propios" ON "cart_items" FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM "carts" c WHERE c."id" = "cart_items"."cart_id" AND c."user_id" = auth.uid()::text))
  WITH CHECK (EXISTS (SELECT 1 FROM "carts" c WHERE c."id" = "cart_items"."cart_id" AND c."user_id" = auth.uid()::text));
