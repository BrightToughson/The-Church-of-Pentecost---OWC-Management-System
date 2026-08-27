-- Completely drop existing schema cleanly
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres, anon, authenticated, service_role;

-- 1. Profiles (Extends auth.users)
CREATE SEQUENCE IF NOT EXISTS profile_custom_id_seq START WITH 111;

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    custom_id TEXT UNIQUE,
    full_name TEXT,
    phone_number TEXT,
    email TEXT,
    role TEXT DEFAULT 'Pending',
    requires_password_change BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger to auto-generate the custom_id like OWC/000111
CREATE OR REPLACE FUNCTION generate_custom_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.custom_id IS NULL THEN
        NEW.custom_id := 'OWC/' || LPAD(nextval('profile_custom_id_seq')::TEXT, 6, '0');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_generate_custom_id
BEFORE INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION generate_custom_id();


-- 2. Ministries table
CREATE TABLE IF NOT EXISTS public.ministries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    leader_id UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Departments table
CREATE TABLE IF NOT EXISTS public.departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    ministry_id UUID REFERENCES public.ministries(id),
    leader_id UUID REFERENCES public.profiles(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Events table
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    event_date TIMESTAMPTZ NOT NULL,
    location TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Event RSVPs table
CREATE TABLE IF NOT EXISTS public.event_rsvps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
    profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'attending',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(event_id, profile_id)
);

-- 6. Requests table (generic for financial aid, prayer, counseling)
CREATE TABLE IF NOT EXISTS public.requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    description TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Giving table
CREATE TABLE IF NOT EXISTS public.giving (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    amount DECIMAL(12,2) NOT NULL,
    currency TEXT DEFAULT 'GHS',
    payment_method TEXT,
    transaction_reference TEXT UNIQUE,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Audit log
CREATE TABLE IF NOT EXISTS public.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    resource_type TEXT NOT NULL,
    resource_id UUID,
    details JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Helper function to check if user is a Super Admin
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
DECLARE
    user_role TEXT;
BEGIN
    SELECT p.role INTO user_role 
    FROM public.profiles p
    WHERE p.id = auth.uid();
    
    RETURN user_role = 'Super Admin';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ENABLE RLS ON ALL TABLES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ministries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.giving ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;


-- RLS POLICIES
-- Profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Super Admins can view all profiles" ON public.profiles FOR SELECT USING (public.is_super_admin());
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Super Admins can manage all profiles" ON public.profiles FOR ALL USING (public.is_super_admin());

-- Events: Everyone can read
CREATE POLICY "Everyone can view events" ON public.events FOR SELECT USING (true);
CREATE POLICY "Super Admins can manage events" ON public.events FOR ALL USING (public.is_super_admin());

-- RSVPs
CREATE POLICY "Users can view own RSVPs" ON public.event_rsvps FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Users can insert own RSVPs" ON public.event_rsvps FOR INSERT WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "Super Admins can view all RSVPs" ON public.event_rsvps FOR ALL USING (public.is_super_admin());

-- Requests
CREATE POLICY "Users can view own requests" ON public.requests FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Users can insert own requests" ON public.requests FOR INSERT WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "Super Admins can manage all requests" ON public.requests FOR ALL USING (public.is_super_admin());

-- Giving
CREATE POLICY "Users can view own giving" ON public.giving FOR SELECT USING (auth.uid() = profile_id);
CREATE POLICY "Users can insert own giving" ON public.giving FOR INSERT WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "Super Admins can view all giving" ON public.giving FOR SELECT USING (public.is_super_admin());

-- Audit Log
CREATE POLICY "Super Admins can view audit log" ON public.audit_log FOR SELECT USING (public.is_super_admin());
CREATE POLICY "Super Admins can insert audit log" ON public.audit_log FOR INSERT WITH CHECK (public.is_super_admin());
