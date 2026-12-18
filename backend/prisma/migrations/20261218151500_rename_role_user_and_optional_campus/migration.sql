-- Rename enum value MAHASISWA -> USER in place (preserves all existing rows)
ALTER TYPE "user_role" RENAME VALUE 'MAHASISWA' TO 'USER';

-- Update users table defaults and allow nullable campus
ALTER TABLE "users"
  ALTER COLUMN "role" SET DEFAULT 'USER',
  ALTER COLUMN "campus" DROP DEFAULT,
  ALTER COLUMN "campus" DROP NOT NULL;
