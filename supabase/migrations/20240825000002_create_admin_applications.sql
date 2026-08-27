-- ============================================================
-- admin_applications table
-- Stores applications from people requesting admin access
-- ============================================================

CREATE TABLE IF NOT EXISTS public.admin_applications (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT          NOT NULL,
    email           TEXT          NOT NULL,
    phone           TEXT          NOT NULL,
    reason          TEXT          NOT NULL,
    status          TEXT          NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'rejected')),
    verified_phone  BOOLEAN       DEFAULT false,
    verified_email  BOOLEAN       DEFAULT false,
    reviewed_by     UUID          REFERENCES public.profiles(id) ON DELETE SET NULL,
    reviewed_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ   DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   DEFAULT NOW()
);

-- Auto-update updated_at
CREATE TRIGGER admin_applications_updated_at
BEFORE UPDATE ON public.admin_applications
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.admin_applications ENABLE ROW LEVEL SECURITY;

-- Anyone (unauthenticated too) can INSERT a new application
CREATE POLICY "Anyone can submit an application"
    ON public.admin_applications FOR INSERT
    WITH CHECK (true);

-- Only Super Admins can read all applications
CREATE POLICY "Super Admins can view all applications"
    ON public.admin_applications FOR SELECT
    USING (public.is_super_admin());

-- Only Super Admins can update (approve / reject)
CREATE POLICY "Super Admins can update applications"
    ON public.admin_applications FOR UPDATE
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- Index for fast pending queries
CREATE INDEX IF NOT EXISTS idx_admin_applications_status
    ON public.admin_applications (status, created_at DESC);
