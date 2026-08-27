-- ============================================================
-- Update audit_log RLS to allow users to insert their own logs
-- ============================================================

-- Drop the old policy that restricted inserts to Super Admins only
DROP POLICY IF EXISTS "Super Admins can insert audit log" ON public.audit_log;

-- Create the new policy allowing authenticated users to insert logs for themselves
CREATE POLICY "Users can insert their own audit log" 
ON public.audit_log 
FOR INSERT 
WITH CHECK (auth.uid() = actor_id);

-- Ensure Super Admins can still insert logs (e.g. for background processes if needed)
CREATE POLICY "Super Admins can insert audit log" 
ON public.audit_log 
FOR INSERT 
WITH CHECK (public.is_super_admin());
