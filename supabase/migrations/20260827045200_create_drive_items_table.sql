CREATE TABLE IF NOT EXISTS public.drive_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    item_type TEXT NOT NULL CHECK (item_type IN ('file', 'folder')),
    parent_id UUID REFERENCES public.drive_items(id) ON DELETE CASCADE,
    storage_path TEXT,
    size_bytes BIGINT,
    mime_type TEXT,
    created_by UUID REFERENCES auth.users(id) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.drive_items ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to view all drive items
DROP POLICY IF EXISTS "Authenticated users can view drive items" ON public.drive_items;
CREATE POLICY "Authenticated users can view drive items"
ON public.drive_items FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to insert drive items
DROP POLICY IF EXISTS "Authenticated users can insert drive items" ON public.drive_items;
CREATE POLICY "Authenticated users can insert drive items"
ON public.drive_items FOR INSERT
TO authenticated
WITH CHECK (true);

-- Allow users to update their own items or super admins
DROP POLICY IF EXISTS "Users can update their own drive items" ON public.drive_items;
CREATE POLICY "Users can update their own drive items"
ON public.drive_items FOR UPDATE
TO authenticated
USING (auth.uid() = created_by OR public.is_super_admin());

-- Allow users to delete their own items or super admins
DROP POLICY IF EXISTS "Users can delete their own drive items" ON public.drive_items;
CREATE POLICY "Users can delete their own drive items"
ON public.drive_items FOR DELETE
TO authenticated
USING (auth.uid() = created_by OR public.is_super_admin());
