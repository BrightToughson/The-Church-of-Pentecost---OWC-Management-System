-- ============================================================
-- otps table
-- Stores temporary one-time passwords for email verification
-- ============================================================

CREATE TABLE IF NOT EXISTS public.otps (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier      TEXT          NOT NULL, -- email or phone number
    code            TEXT          NOT NULL,
    expires_at      TIMESTAMPTZ   NOT NULL,
    verified        BOOLEAN       DEFAULT false,
    created_at      TIMESTAMPTZ   DEFAULT NOW()
);

-- Index for fast lookup by identifier and code
CREATE INDEX IF NOT EXISTS idx_otps_identifier_code 
    ON public.otps (identifier, code);

-- Enable RLS (Service role can bypass, no public access needed)
ALTER TABLE public.otps ENABLE ROW LEVEL SECURITY;
