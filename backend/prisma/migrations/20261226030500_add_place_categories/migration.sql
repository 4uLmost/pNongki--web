-- Add multi-category support while preserving `category` as the primary category
ALTER TABLE "places"
  ADD COLUMN "categories" "place_category"[] DEFAULT ARRAY['NONGKRONG']::"place_category"[];

-- Backfill existing rows from their single `category` column
UPDATE "places"
SET "categories" = ARRAY["category"]::"place_category"[]
WHERE "categories" IS NULL OR cardinality("categories") = 0 OR "categories" <> ARRAY["category"]::"place_category"[];

-- Enforce NOT NULL once all rows are populated
ALTER TABLE "places"
  ALTER COLUMN "categories" SET NOT NULL;

-- GIN index for efficient array containment queries (`categories @> ARRAY[...]`)
CREATE INDEX "places_categories_idx" ON "places" USING GIN ("categories");
