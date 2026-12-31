ALTER TABLE "orders" ADD COLUMN "refund_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "stock_holds" ADD COLUMN "holder_id" uuid;--> statement-breakpoint
UPDATE "stock_holds" SET "holder_id" = "orders"."user_id" FROM "orders" WHERE "orders"."id" = "stock_holds"."order_id";--> statement-breakpoint
ALTER TABLE "stock_holds" ALTER COLUMN "holder_id" SET NOT NULL;