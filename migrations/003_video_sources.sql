ALTER TABLE savor.recipes ADD COLUMN IF NOT EXISTS source_video jsonb;
ALTER TABLE savor.ai_imports ADD COLUMN IF NOT EXISTS source_text text;
ALTER TABLE savor.ai_imports ADD COLUMN IF NOT EXISTS source_video jsonb;
