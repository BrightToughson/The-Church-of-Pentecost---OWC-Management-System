-- Migration: Seed department users
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
    dept_email TEXT;
    dept_role TEXT;
    new_uid UUID;
    pw_hash TEXT;
    departments TEXT[][] := ARRAY[
        ['secretariat@owc.com', 'Secretariat Admin'],
        ['finance@owc.com', 'Finance Admin'],
        ['evangelism@owc.com', 'Evangelism Admin'],
        ['welfare@owc.com', 'Welfare Admin'],
        ['childrens@owc.com', 'Childrens Admin'],
        ['youth@owc.com', 'Youth Admin'],
        ['womens@owc.com', 'Womens Admin'],
        ['mens@owc.com', 'Mens Admin'],
        ['prayer@owc.com', 'Prayer Admin']
    ];
    dept TEXT[];
BEGIN
    pw_hash := extensions.crypt('Qwerty!1', extensions.gen_salt('bf'));

    FOREACH dept SLICE 1 IN ARRAY departments
    LOOP
        dept_email := dept[1];
        dept_role := dept[2];
        new_uid := gen_random_uuid();

        -- Check if user already exists to prevent duplicate key errors on multiple runs
        IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = dept_email) THEN
            -- Insert into auth.users (ensure ALL token columns are empty strings, NOT NULL, to prevent Supabase Auth crashes)
            INSERT INTO auth.users (
                instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, 
                recovery_sent_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data, 
                created_at, updated_at, confirmation_token, email_change, email_change_token_new, 
                recovery_token, email_change_token_current, phone_change, phone_change_token, reauthentication_token
            ) VALUES (
                '00000000-0000-0000-0000-000000000000', new_uid, 'authenticated', 'authenticated', dept_email, pw_hash, now(),
                now(), now(), '{"provider":"email","providers":["email"]}', '{}',
                now(), now(), '', '', '', '', '', '', '', ''
            );

            -- Insert into auth.identities
            INSERT INTO auth.identities (
                id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
            ) VALUES (
                new_uid::text, new_uid, format('{"sub":"%s","email":"%s"}', new_uid::text, dept_email)::jsonb, 'email', now(), now(), now()
            );

            -- Insert into public.user_roles
            INSERT INTO public.user_roles (user_id, role)
            VALUES (new_uid, dept_role)
            ON CONFLICT (user_id) DO UPDATE SET role = EXCLUDED.role;
        END IF;
    END LOOP;
END $$;
