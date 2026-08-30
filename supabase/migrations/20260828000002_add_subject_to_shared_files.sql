-- Add subject column to shared_files table
ALTER TABLE public.shared_files ADD COLUMN IF NOT EXISTS subject TEXT;
