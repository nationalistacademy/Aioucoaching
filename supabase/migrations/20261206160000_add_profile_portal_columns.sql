-- Add student-portal columns to profiles (nullable; role stays in JWT app_metadata).
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS student_id text,
  ADD COLUMN IF NOT EXISTS programme   text;
