-- ============================================================
-- Realtime data: audit_log triggers + giving index
-- ============================================================

-- ── 1. Helper: insert into audit_log safely ─────────────────
CREATE OR REPLACE FUNCTION public.log_audit_event(
    p_actor_id      UUID,
    p_action        TEXT,
    p_resource_type TEXT,
    p_resource_id   UUID,
    p_details       JSONB DEFAULT '{}'::JSONB
)
RETURNS VOID AS $$
BEGIN
    INSERT INTO public.audit_log (actor_id, action, resource_type, resource_id, details)
    VALUES (p_actor_id, p_action, p_resource_type, p_resource_id, p_details);
EXCEPTION WHEN OTHERS THEN
    -- Never let audit logging break the main transaction
    NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ── 2. Trigger: new profile created (member/admin added) ─────
CREATE OR REPLACE FUNCTION public.audit_profile_insert()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM public.log_audit_event(
        auth.uid(),
        'member_added',
        'profiles',
        NEW.id,
        jsonb_build_object('full_name', NEW.full_name, 'role', NEW.role)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_audit_profile_insert ON public.profiles;
CREATE TRIGGER trg_audit_profile_insert
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.audit_profile_insert();


-- ── 3. Trigger: offering / giving recorded ───────────────────
CREATE OR REPLACE FUNCTION public.audit_giving_insert()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM public.log_audit_event(
        NEW.profile_id,
        'offering_recorded',
        'giving',
        NEW.id,
        jsonb_build_object(
            'amount',   NEW.amount,
            'currency', NEW.currency,
            'method',   NEW.payment_method
        )
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_audit_giving_insert ON public.giving;
CREATE TRIGGER trg_audit_giving_insert
AFTER INSERT ON public.giving
FOR EACH ROW EXECUTE FUNCTION public.audit_giving_insert();


-- ── 4. Trigger: file shared (shared_files) ───────────────────
-- Only create if the table exists
DO $$
BEGIN
    IF EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'shared_files'
    ) THEN
        EXECUTE $trigger$
            CREATE OR REPLACE FUNCTION public.audit_file_shared()
            RETURNS TRIGGER AS $fn$
            BEGIN
                PERFORM public.log_audit_event(
                    NEW.sender_id,
                    'file_shared',
                    'shared_files',
                    NEW.id,
                    jsonb_build_object('file_name', NEW.file_name, 'receiver_id', NEW.receiver_id)
                );
                RETURN NEW;
            END;
            $fn$ LANGUAGE plpgsql SECURITY DEFINER;
        $trigger$;

        DROP TRIGGER IF EXISTS trg_audit_file_shared ON public.shared_files;
        EXECUTE $trigger$
            CREATE TRIGGER trg_audit_file_shared
            AFTER INSERT ON public.shared_files
            FOR EACH ROW EXECUTE FUNCTION public.audit_file_shared();
        $trigger$;
    END IF;
END $$;


-- ── 5. Index on giving for fast monthly sum queries ──────────
CREATE INDEX IF NOT EXISTS idx_giving_created_at
    ON public.giving (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_giving_status_created
    ON public.giving (status, created_at DESC);

-- ── 6. Index on audit_log for fast recent-activity queries ───
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at
    ON public.audit_log (created_at DESC);

-- ── 7. Allow Super Admins to read audit_log ──────────────────
-- (Policy may already exist — use IF NOT EXISTS pattern)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE tablename = 'audit_log'
          AND policyname = 'Super Admins can view audit log'
    ) THEN
        EXECUTE $p$
            CREATE POLICY "Super Admins can view audit log"
                ON public.audit_log FOR SELECT
                USING (public.is_super_admin());
        $p$;
    END IF;
END $$;
