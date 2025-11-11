-- Create tasks table for Kanban board
CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'NOT_STARTED' CHECK (status IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED')),
  priority TEXT NOT NULL DEFAULT 'MEDIUM' CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
  assigned_to_name TEXT,
  due_date DATE,
  not_started_at TIMESTAMPTZ DEFAULT now(),
  in_progress_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (temporary for testing phase)
CREATE POLICY "Anyone can view tasks" 
ON public.tasks 
FOR SELECT 
USING (true);

CREATE POLICY "Anyone can create tasks" 
ON public.tasks 
FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Anyone can update tasks" 
ON public.tasks 
FOR UPDATE 
USING (true);

CREATE POLICY "Anyone can delete tasks" 
ON public.tasks 
FOR DELETE 
USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_tasks_updated_at
BEFORE UPDATE ON public.tasks
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert some sample tasks for testing
INSERT INTO public.tasks (title, description, priority, assigned_to_name, due_date, status)
VALUES 
  ('Design landing page', 'Create wireframes and high-fidelity mockups for the new landing page', 'HIGH', 'Sarah Chen', '2025-12-05', 'NOT_STARTED'),
  ('Implement authentication', 'Set up user login and registration with email verification', 'HIGH', 'Mike Johnson', '2025-12-03', 'IN_PROGRESS'),
  ('Write API documentation', 'Document all REST endpoints with examples', 'MEDIUM', 'Lisa Wong', '2025-12-10', 'NOT_STARTED'),
  ('Fix mobile responsiveness', 'Ensure dashboard works on mobile devices', 'MEDIUM', 'Tom Davis', '2025-12-04', 'IN_PROGRESS'),
  ('Deploy to production', 'Set up CI/CD pipeline and deploy', 'HIGH', 'Sarah Chen', '2025-12-15', 'NOT_STARTED'),
  ('Code review PR #234', 'Review and merge the authentication changes', 'LOW', 'Mike Johnson', '2025-12-02', 'COMPLETED'),
  ('Update dependencies', 'Upgrade all npm packages to latest versions', 'LOW', 'Lisa Wong', '2025-12-08', 'NOT_STARTED'),
  ('Performance optimization', 'Optimize database queries and reduce load times', 'MEDIUM', 'Tom Davis', '2025-12-12', 'NOT_STARTED');