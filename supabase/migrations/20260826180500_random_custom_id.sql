-- ============================================================
-- Update generate_custom_id() to use random alphanumeric strings
-- instead of a sequential number.
-- ============================================================

CREATE OR REPLACE FUNCTION public.generate_custom_id()
RETURNS TRIGGER AS $$
DECLARE
    chars TEXT := 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    new_id TEXT;
    is_unique BOOLEAN := false;
BEGIN
    IF NEW.custom_id IS NULL THEN
        -- Loop until we generate a unique ID
        WHILE NOT is_unique LOOP
            new_id := '';
            FOR i IN 1..6 LOOP
                new_id := new_id || substr(chars, (random() * (length(chars) - 1) + 1)::integer, 1);
            END LOOP;
            
            new_id := 'OWC/' || new_id;
            
            -- Check if this ID already exists
            IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE custom_id = new_id) THEN
                is_unique := true;
            END IF;
        END LOOP;
        
        NEW.custom_id := new_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
