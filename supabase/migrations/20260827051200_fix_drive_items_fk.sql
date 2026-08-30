ALTER TABLE public.drive_items
DROP CONSTRAINT IF EXISTS drive_items_created_by_fkey,
ADD CONSTRAINT drive_items_created_by_fkey 
  FOREIGN KEY (created_by) 
  REFERENCES auth.users(id) 
  ON DELETE CASCADE;
