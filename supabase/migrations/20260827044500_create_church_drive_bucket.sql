-- ============================================================
-- Create the church_drive storage bucket
-- ============================================================

-- Insert the bucket into the storage schema
INSERT INTO storage.buckets (id, name, public)
VALUES ('church_drive', 'church_drive', false)
ON CONFLICT (id) DO NOTHING;



-- Allow authenticated users to view/download files in church_drive
DROP POLICY IF EXISTS "Authenticated users can view church_drive files" ON storage.objects;
CREATE POLICY "Authenticated users can view church_drive files"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'church_drive');

-- Allow super admins and departments to upload files to church_drive
DROP POLICY IF EXISTS "Admins can upload files to church_drive" ON storage.objects;
CREATE POLICY "Admins can upload files to church_drive"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id = 'church_drive' AND
    (
        public.is_super_admin() OR
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role != 'user'
        )
    )
);

-- Allow super admins to delete files
DROP POLICY IF EXISTS "Super admins can delete files from church_drive" ON storage.objects;
CREATE POLICY "Super admins can delete files from church_drive"
ON storage.objects FOR DELETE
TO authenticated
USING (
    bucket_id = 'church_drive' AND public.is_super_admin()
);
