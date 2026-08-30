DROP POLICY IF EXISTS "Finance can read transactions" ON public.finance_transactions;
CREATE POLICY "Finance can read transactions"
    ON public.finance_transactions FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Finance Admin', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can insert transactions" ON public.finance_transactions;
CREATE POLICY "Finance can insert transactions"
    ON public.finance_transactions FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Finance Admin', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can update transactions" ON public.finance_transactions;
CREATE POLICY "Finance can update transactions"
    ON public.finance_transactions FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Finance Admin', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can delete transactions" ON public.finance_transactions;
CREATE POLICY "Finance can delete transactions"
    ON public.finance_transactions FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Finance Admin', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can read budgets" ON public.finance_budgets;
CREATE POLICY "Finance can read budgets"
    ON public.finance_budgets FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Finance Admin', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can insert budgets" ON public.finance_budgets;
CREATE POLICY "Finance can insert budgets"
    ON public.finance_budgets FOR INSERT
    TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Finance Admin', 'Super Admin')
        )
    );

DROP POLICY IF EXISTS "Finance can update budgets" ON public.finance_budgets;
CREATE POLICY "Finance can update budgets"
    ON public.finance_budgets FOR UPDATE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.profiles
            WHERE id = auth.uid() AND role IN ('Finance', 'Finance Admin', 'Super Admin')
        )
    );
