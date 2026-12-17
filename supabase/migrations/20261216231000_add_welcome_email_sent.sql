-- Add welcome_email_sent flag to profiles to track if welcome email was sent
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS welcome_email_sent boolean DEFAULT false NOT NULL;
