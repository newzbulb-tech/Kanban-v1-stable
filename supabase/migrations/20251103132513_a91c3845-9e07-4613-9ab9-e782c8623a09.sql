-- Add portco_name column to tasks table
ALTER TABLE public.tasks 
ADD COLUMN portco_name TEXT;