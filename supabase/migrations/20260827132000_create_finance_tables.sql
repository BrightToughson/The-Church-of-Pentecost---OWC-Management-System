DO $$ BEGIN
    CREATE TYPE finance_transaction_type AS ENUM ('income', 'expense');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE finance_transaction_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS public.finance_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type finance_transaction_type NOT NULL,
    category TEXT NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    transaction_date DATE NOT NULL,
    description TEXT NOT NULL,
    receipt_url TEXT,
    status finance_transaction_status NOT NULL DEFAULT 'pending',
    recorded_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.finance_budgets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category TEXT NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    budget_year INTEGER NOT NULL,
    budget_month INTEGER NOT NULL,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(category, budget_year, budget_month)
);

ALTER TABLE public.finance_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finance_budgets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Finance can read transactions" ON public.finance_transactions;
CREATE POLICY "Finance can read transactions"
    ON public.finance_transactions FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can insert transactions" ON public.finance_transactions;
CREATE POLICY "Finance can insert transactions"
    ON public.finance_transactions FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can update transactions" ON public.finance_transactions;
CREATE POLICY "Finance can update transactions"
    ON public.finance_transactions FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can delete transactions" ON public.finance_transactions;
CREATE POLICY "Finance can delete transactions"
    ON public.finance_transactions FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can read budgets" ON public.finance_budgets;
CREATE POLICY "Finance can read budgets"
    ON public.finance_budgets FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can insert budgets" ON public.finance_budgets;
CREATE POLICY "Finance can insert budgets"
    ON public.finance_budgets FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can update budgets" ON public.finance_budgets;
CREATE POLICY "Finance can update budgets"
    ON public.finance_budgets FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Super Admin')
        )
    );
