-- Row Level Security del catálogo.
-- Roles de Supabase: anon (visitante) y authenticated (cliente con sesión). Ya existen en Supabase;
-- se crean aquí solo si faltan (Postgres local / PGlite) para que las políticas sean idénticas.
-- El servidor de Next se conecta con el rol propietario (salta RLS) y además filtra por estado;
-- RLS protege cualquier acceso directo con la clave anónima.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
ALTER TABLE "brands" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "perfume_details" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "product_variants" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "product_images" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "product_looks" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "newsletter_subscribers" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO anon, authenticated;
--> statement-breakpoint
GRANT SELECT ON "brands", "categories", "products", "perfume_details", "product_variants", "product_images", "product_looks" TO anon, authenticated;
--> statement-breakpoint
-- Marcas y categorías: lectura pública.
CREATE POLICY "brands_lectura_publica" ON "brands" FOR SELECT TO anon, authenticated USING (true);
--> statement-breakpoint
CREATE POLICY "categories_lectura_publica" ON "categories" FOR SELECT TO anon, authenticated USING (true);
--> statement-breakpoint
-- Productos: solo los publicados (los borradores no se ven fuera del admin).
CREATE POLICY "products_lectura_publicados" ON "products" FOR SELECT TO anon, authenticated
  USING ("status" = 'publicado');
--> statement-breakpoint
-- Datos hijos: visibles solo si su producto está publicado.
CREATE POLICY "perfume_details_lectura_publicados" ON "perfume_details" FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM "products" p WHERE p."id" = "perfume_details"."product_id" AND p."status" = 'publicado'));
--> statement-breakpoint
CREATE POLICY "variants_lectura_publicados" ON "product_variants" FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM "products" p WHERE p."id" = "product_variants"."product_id" AND p."status" = 'publicado'));
--> statement-breakpoint
CREATE POLICY "images_lectura_publicados" ON "product_images" FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM "products" p WHERE p."id" = "product_images"."product_id" AND p."status" = 'publicado'));
--> statement-breakpoint
CREATE POLICY "looks_lectura_publicados" ON "product_looks" FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM "products" p WHERE p."id" = "product_looks"."product_id" AND p."status" = 'publicado'));
--> statement-breakpoint
-- Newsletter: sin políticas para anon/authenticated = sin acceso directo. Solo el servidor escribe.
