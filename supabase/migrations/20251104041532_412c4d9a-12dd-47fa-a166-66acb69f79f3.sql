-- Add hidden and deleted_at fields to tasks table
ALTER TABLE public.tasks 
ADD COLUMN hidden boolean NOT NULL DEFAULT false,
ADD COLUMN deleted_at timestamp with time zone;

-- Create index for better performance on filtering
CREATE INDEX idx_tasks_hidden ON public.tasks(hidden);
CREATE INDEX idx_tasks_deleted_at ON public.tasks(deleted_at);