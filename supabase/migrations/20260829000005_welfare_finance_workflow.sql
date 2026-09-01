-- Migration: 20260829000005_welfare_finance_workflow
-- Description: Create public welfare applications table and integrate welfare cases with finance.

-- 1. Create welfare_applications table
CREATE TABLE IF NOT EXISTS public.welfare_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT,
    reason_for_help TEXT NOT NULL,
    status TEXT DEFAULT 'Pending Review', -- Pending Review, Interview Scheduled, Accepted, Rejected
    interview_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Enable RLS on welfare_applications
ALTER TABLE public.welfare_applications ENABLE ROW LEVEL SECURITY;

-- 3. Create RLS Policies
-- Allow anyone to insert (public form)
DROP POLICY IF EXISTS "Allow public insert to welfare_applications" ON public.welfare_applications;
CREATE POLICY "Allow public insert to welfare_applications" ON public.welfare_applications FOR INSERT WITH CHECK (true);

-- Allow authenticated users to view
DROP POLICY IF EXISTS "Allow authenticated read on welfare_applications" ON public.welfare_applications;
CREATE POLICY "Allow authenticated read on welfare_applications" ON public.welfare_applications FOR SELECT USING (auth.role() = 'authenticated');

-- Allow authenticated users to update
DROP POLICY IF EXISTS "Allow authenticated update on welfare_applications" ON public.welfare_applications;
CREATE POLICY "Allow authenticated update on welfare_applications" ON public.welfare_applications FOR UPDATE USING (auth.role() = 'authenticated');

-- 4. Modify welfare_cases to link to applications and finance
ALTER TABLE public.welfare_cases ADD COLUMN IF NOT EXISTS application_id UUID REFERENCES public.welfare_applications(id) ON DELETE SET NULL;
ALTER TABLE public.welfare_cases ADD COLUMN IF NOT EXISTS finance_status TEXT DEFAULT 'Pending'; -- Pending, Paid, Rejected
ALTER TABLE public.welfare_cases ADD COLUMN IF NOT EXISTS finance_processed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL;
ALTER TABLE public.welfare_cases ADD COLUMN IF NOT EXISTS paid_date TIMESTAMPTZ;
