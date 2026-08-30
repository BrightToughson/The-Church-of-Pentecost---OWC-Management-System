-- ============================================================
-- Add DELETE policy for admin_applications
-- ============================================================

-- Only Super Admins can delete applications
DROP POLICY IF EXISTS "Super Admins can delete applications" ON public.admin_applications;
CREATE POLICY "Super Admins can delete applications"
    ON public.admin_applications FOR DELETE
    USING (public.is_super_admin());
