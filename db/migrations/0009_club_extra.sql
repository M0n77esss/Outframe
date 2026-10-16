-- Outspace Club (Fase 5): libro de puntos INALTERABLE, RLS y reglas por defecto.

-- El libro solo admite inserciones. UPDATE y DELETE se bloquean, salvo al borrar una cuenta
-- (el servidor activa outspace.permitir_borrado dentro de esa transacción; Ley 1581).
CREATE OR REPLACE FUNCTION loyalty_ledger_inalterable() RETURNS trigger LANGUAGE plpgsql AS $f$
BEGIN
  IF TG_OP = 'DELETE' AND current_setting('outspace.permitir_borrado', true) = 'si' THEN
    RETURN OLD;
  END IF;
  IF TG_OP = 'UPDATE' AND current_setting('outspace.permitir_borrado', true) = 'si' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'loyalty_ledger es inalterable: registra un ajuste en vez de editar';
END
$f$;
--> statement-breakpoint
CREATE TRIGGER loyalty_ledger_inalterable
  BEFORE UPDATE OR DELETE ON "loyalty_ledger"
  FOR EACH ROW EXECUTE FUNCTION loyalty_ledger_inalterable();
--> statement-breakpoint
INSERT INTO "loyalty_settings" ("key", "settings") VALUES ('default', '{"copPerPoint":1000,"pointValueCop":10,"maxRedeemPercent":30,"pendingBusinessDays":5,"expiryMonths":12,"expiryNoticeDays":30,"earlyAccessHours":24,"bonuses":{"signup":100,"reviewWithPhoto":50},"tiers":[{"key":"despegue","name":"Despegue","minSpentCop":0,"multiplier":1,"freeShipping":false,"earlyAccess":false,"birthdayMultiplier":2,"surprise":false,"perks":["1 punto por cada $ 1.000","Puntos dobles en tu mes de cumpleaños","100 puntos de bienvenida"]},{"key":"orbita","name":"Órbita","minSpentCop":800000,"multiplier":1.25,"freeShipping":true,"earlyAccess":true,"birthdayMultiplier":2,"surprise":false,"perks":["x1,25 puntos en cada compra","Envío gratis siempre","Acceso anticipado a los drops"]},{"key":"galaxia","name":"Galaxia","minSpentCop":2000000,"multiplier":1.5,"freeShipping":true,"earlyAccess":true,"birthdayMultiplier":3,"surprise":true,"perks":["x1,5 puntos en cada compra","Regalo de cumpleaños mejorado (puntos x3)","Envío gratis y acceso anticipado","Producto sorpresa en algunos pedidos"]}]}'::jsonb)
ON CONFLICT ("key") DO NOTHING;
--> statement-breakpoint
ALTER TABLE "loyalty_settings" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "loyalty_members" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "loyalty_ledger" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "loyalty_notices" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
-- Las reglas son públicas (la página /club las muestra); solo el servidor las cambia.
GRANT SELECT ON "loyalty_settings" TO anon, authenticated;
--> statement-breakpoint
CREATE POLICY "loyalty_settings_lectura" ON "loyalty_settings" FOR SELECT TO anon, authenticated USING (true);
--> statement-breakpoint
-- Cada socio ve SOLO su tarjeta y sus movimientos; nadie de fuera escribe en el libro.
GRANT SELECT ON "loyalty_members", "loyalty_ledger" TO authenticated;
--> statement-breakpoint
CREATE POLICY "loyalty_members_propio" ON "loyalty_members" FOR SELECT TO authenticated USING ("user_id" = auth.uid());
--> statement-breakpoint
CREATE POLICY "loyalty_ledger_propio" ON "loyalty_ledger" FOR SELECT TO authenticated USING ("user_id" = auth.uid());
--> statement-breakpoint
REVOKE ALL ON "loyalty_notices" FROM anon, authenticated;
