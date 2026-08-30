CREATE TABLE IF NOT EXISTS public.shared_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    receiver_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    file_url TEXT,
    message TEXT,
    file_name TEXT,
    file_type TEXT,
    status TEXT DEFAULT 'unread',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.shared_files ENABLE ROW LEVEL SECURITY;

-- Allow users to insert if they are the sender
CREATE POLICY "Users can insert shared_files as sender" 
ON public.shared_files 
FOR INSERT 
WITH CHECK (auth.uid() = sender_id);

-- Allow users to view if they are the sender or receiver
CREATE POLICY "Users can view their shared_files" 
ON public.shared_files 
FOR SELECT 
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Allow receiver to update the status (e.g., mark as read)
CREATE POLICY "Receivers can update shared_files" 
ON public.shared_files 
FOR UPDATE 
USING (auth.uid() = receiver_id);

-- Trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_shared_files_updated_at
BEFORE UPDATE ON public.shared_files
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();
