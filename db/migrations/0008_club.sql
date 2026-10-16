CREATE TYPE "public"."loyalty_entry_type" AS ENUM('pendiente', 'ganado', 'canjeado', 'caducado', 'anulado', 'ajuste');--> statement-breakpoint
CREATE TYPE "public"."loyalty_tier" AS ENUM('despegue', 'orbita', 'galaxia');--> statement-breakpoint
CREATE TABLE "loyalty_ledger" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" "loyalty_entry_type" NOT NULL,
	"points" integer NOT NULL,
	"order_id" uuid,
	"related_id" uuid,
	"reason" text NOT NULL,
	"expires_at" timestamp with time zone,
	"created_by" uuid,
	"dedupe_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loyalty_ledger_points_nonzero" CHECK ("loyalty_ledger"."points" <> 0)
);
--> statement-breakpoint
CREATE TABLE "loyalty_members" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"member_number" text NOT NULL,
	"tier" "loyalty_tier" DEFAULT 'despegue' NOT NULL,
	"spent_last_12m_cop" integer DEFAULT 0 NOT NULL,
	"seen_tier" "loyalty_tier" DEFAULT 'despegue' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loyalty_members_member_number_unique" UNIQUE("member_number")
);
--> statement-breakpoint
CREATE TABLE "loyalty_notices" (
	"user_id" uuid NOT NULL,
	"key" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "loyalty_notices_user_id_key_pk" PRIMARY KEY("user_id","key")
);
--> statement-breakpoint
CREATE TABLE "loyalty_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"settings" jsonb NOT NULL,
	"updated_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "orders" DROP CONSTRAINT "orders_totals_valid";--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "points_redeemed" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "points_discount_cop" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "delivered_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "loyalty_ledger" ADD CONSTRAINT "loyalty_ledger_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "loyalty_ledger_user_idx" ON "loyalty_ledger" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_ledger_dedupe_idx" ON "loyalty_ledger" USING btree ("user_id","dedupe_key");--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_totals_valid" CHECK ("orders"."subtotal_cop" >= 0 AND "orders"."discount_cop" >= 0 AND "orders"."shipping_cop" >= 0 AND "orders"."points_discount_cop" >= 0 AND "orders"."total_cop" = "orders"."subtotal_cop" - "orders"."discount_cop" - "orders"."points_discount_cop" + "orders"."shipping_cop");