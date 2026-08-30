CREATE TABLE IF NOT EXISTS public.finance_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    type finance_transaction_type NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insert defaults
INSERT INTO public.finance_categories (name, type) VALUES
('Tithes', 'income'),
('Offerings', 'income'),
('Donations', 'income'),
('Projects', 'expense'),
('Utilities', 'expense'),
('Welfare', 'expense'),
('Events', 'expense'),
('Maintenance', 'expense')
ON CONFLICT (name) DO NOTHING;

ALTER TABLE public.finance_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Finance can manage categories" ON public.finance_categories;
CREATE POLICY "Finance can manage categories"
    ON public.finance_categories FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Finance Admin', 'Super Admin')
        )
    );
