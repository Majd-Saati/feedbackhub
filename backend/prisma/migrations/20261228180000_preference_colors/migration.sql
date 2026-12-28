-- The colors that a user chose for the web app. Empty means the default color.
ALTER TABLE "user_preferences"
  ADD COLUMN "main_color" VARCHAR(7),
  ADD COLUMN "secondary_color" VARCHAR(7);

-- The same format as the color of a status. Prisma cannot express these rules.
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_main_color_check" CHECK ("main_color" ~ '^#[0-9a-f]{6}$');
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_secondary_color_check" CHECK ("secondary_color" ~ '^#[0-9a-f]{6}$');
