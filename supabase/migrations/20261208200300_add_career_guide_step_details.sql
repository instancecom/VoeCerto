ALTER TABLE public.career_guide_steps
  ADD COLUMN estimated_time text,
  ADD COLUMN estimated_cost text,
  ADD COLUMN what_is text,
  ADD COLUMN why_it_matters text,
  ADD COLUMN action_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN useful_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN mike_tip text;

ALTER TABLE public.guide_step_progress
  ADD COLUMN completed_items jsonb NOT NULL DEFAULT '[]'::jsonb;
