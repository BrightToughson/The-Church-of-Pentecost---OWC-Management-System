-- Add visibility columns for trash support
ALTER TABLE public.shared_files 
ADD COLUMN IF NOT EXISTS sender_visibility TEXT DEFAULT 'active',
ADD COLUMN IF NOT EXISTS receiver_visibility TEXT DEFAULT 'active';

-- Allow senders to update their own messages (required for unsending or trashing sent messages)
CREATE POLICY "Senders can update their shared_files" 
ON public.shared_files 
FOR UPDATE 
USING (auth.uid() = sender_id);
