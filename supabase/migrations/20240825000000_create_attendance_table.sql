-- ============================================================
-- Attendance table
-- Records headcount per service per date
-- ============================================================

CREATE TABLE IF NOT EXISTS public.attendance (
    id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    service_date  DATE          NOT NULL,                         -- Sunday (or midweek) date
    service_type  TEXT          NOT NULL                          -- 'Main Service' | 'Sunday School' | 'Bible Study'
                  CHECK (service_type IN ('Main Service', 'Sunday School', 'Bible Study')),
    count         INTEGER       NOT NULL CHECK (count >= 0),      -- headcount
    recorded_by   UUID          REFERENCES public.profiles(id) ON DELETE SET NULL,
    notes         TEXT,
    created_at    TIMESTAMPTZ   DEFAULT NOW(),
    updated_at    TIMESTAMPTZ   DEFAULT NOW(),

    -- Only one record per service type per date
    UNIQUE (service_date, service_type)
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER attendance_updated_at
BEFORE UPDATE ON public.attendance
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- Super Admins can do everything
CREATE POLICY "Super Admins can manage attendance"
    ON public.attendance FOR ALL
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- All authenticated users can read attendance (for reporting)
CREATE POLICY "Authenticated users can view attendance"
    ON public.attendance FOR SELECT
    USING (auth.role() = 'authenticated');

-- ── Seed: last 5 Sundays + associated services ──────────────
-- (Remove or adjust after first real data is entered)
DO $$
DECLARE
    s DATE;
    dates DATE[] := ARRAY[
        CURRENT_DATE - ((EXTRACT(DOW FROM CURRENT_DATE)::int + 0) % 7)::int,
        CURRENT_DATE - ((EXTRACT(DOW FROM CURRENT_DATE)::int + 0) % 7)::int - 7,
        CURRENT_DATE - ((EXTRACT(DOW FROM CURRENT_DATE)::int + 0) % 7)::int - 14,
        CURRENT_DATE - ((EXTRACT(DOW FROM CURRENT_DATE)::int + 0) % 7)::int - 21,
        CURRENT_DATE - ((EXTRACT(DOW FROM CURRENT_DATE)::int + 0) % 7)::int - 28
    ];
    counts INT[] := ARRAY[358, 301, 334, 287, 312];
    ss_counts INT[] := ARRAY[142, 118, 131, 109, 126];
    bs_counts INT[] := ARRAY[89, 74, 82, 68, 79];
BEGIN
    FOR i IN 1..5 LOOP
        s := dates[i];
        INSERT INTO public.attendance (service_date, service_type, count)
        VALUES
            (s, 'Main Service',  counts[i]),
            (s, 'Sunday School', ss_counts[i]),
            (s, 'Bible Study',   bs_counts[i])
        ON CONFLICT (service_date, service_type) DO NOTHING;
    END LOOP;
END $$;
