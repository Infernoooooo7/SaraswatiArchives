-- Full-text and fuzzy search for stories.
-- Extensions go into a dedicated `extensions` schema (Supabase convention).
CREATE SCHEMA IF NOT EXISTS extensions;
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
--> statement-breakpoint

-- Weighted search document: title (A), tags (B), summary + place + region (C),
-- body (D). The 'simple' configuration does no stemming, which keeps it fair
-- across Indian languages and scripts.
CREATE OR REPLACE FUNCTION saraswati.story_search_vector_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('simple', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(array_to_string(NEW.tags, ' '), '')), 'B') ||
    setweight(to_tsvector('simple',
      coalesce(NEW.summary, '') || ' ' ||
      coalesce(NEW.place, '') || ' ' ||
      coalesce(replace(NEW.region, '-', ' '), '')), 'C') ||
    setweight(to_tsvector('simple', coalesce(NEW.content_text, '')), 'D');
  RETURN NEW;
END;
$$;
--> statement-breakpoint

CREATE TRIGGER story_search_vector_trg
BEFORE INSERT OR UPDATE OF title, tags, summary, place, region, content_text
ON saraswati.story
FOR EACH ROW
EXECUTE FUNCTION saraswati.story_search_vector_update();
--> statement-breakpoint

-- Fast ILIKE matching on titles for partial words and other scripts.
CREATE INDEX IF NOT EXISTS story_title_trgm_idx
  ON saraswati.story USING gin (title extensions.gin_trgm_ops);
--> statement-breakpoint

-- Tag filtering.
CREATE INDEX IF NOT EXISTS story_tags_idx ON saraswati.story USING gin (tags);
