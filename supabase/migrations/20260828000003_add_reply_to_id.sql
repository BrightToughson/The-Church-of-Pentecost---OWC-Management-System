-- Add reply_to_id column to shared_files for threaded replies
ALTER TABLE public.shared_files
  ADD COLUMN IF NOT EXISTS reply_to_id UUID REFERENCES public.shared_files(id) ON DELETE SET NULL;
