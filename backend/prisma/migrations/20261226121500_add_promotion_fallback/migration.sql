-- Allow general/fallback hero banners not tied to a specific place
ALTER TABLE "promotions"
  DROP CONSTRAINT "promotions_place_id_fkey",
  ALTER COLUMN "place_id" DROP NOT NULL,
  ADD COLUMN "is_fallback" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "promotions"
  ADD CONSTRAINT "promotions_place_id_fkey"
  FOREIGN KEY ("place_id") REFERENCES "places"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "promotions_is_fallback_status_idx" ON "promotions"("is_fallback", "status");
