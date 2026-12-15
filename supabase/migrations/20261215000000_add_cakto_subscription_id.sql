-- Add cakto_subscription_id column to profiles for Cakto API cancellation
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cakto_subscription_id text DEFAULT NULL;
