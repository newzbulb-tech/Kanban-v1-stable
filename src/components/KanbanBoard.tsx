import { useState, useEffect, useMemo } from "react";
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, closestCorners } from "@dnd-kit/core";
import { supabase } from "@/integrations/supabase/client";
import { KanbanColumn } from "./KanbanColumn";
import { TaskCard } from "./TaskCard";
import { CreateTaskDialog } from "./CreateTaskDialog";
import { EditTaskDialog } from "./EditTaskDialog";
import { AccomplishedTasksDialog } from "./AccomplishedTasksDialog";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Plus, Filter, X, Archive } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "./ui/popover";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";

export type TaskPriority = "HIGH" | "MEDIUM" | "LOW";
export type TaskStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to_name: string | null;
  portco_name: string | null;
  due_date: string | null;
  not_started_at: string | null;
  in_progress_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  hidden: boolean;
  deleted_at: string | null;
}

const COLUMN_CONFIG = [
  { id: "NOT_STARTED" as TaskStatus, title: "Not Started", color: "bg-slate-100" },
  { id: "IN_PROGRESS" as TaskStatus, title: "In Progress", color: "bg-blue-50" },
  { id: "COMPLETED" as TaskStatus, title: "Completed", color: "bg-green-50" },
];

export function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterPortco, setFilterPortco] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("");
  const [isAccomplishedDialogOpen, setIsAccomplishedDialogOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);

  useEffect(() => {
    loadTasks();
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      // Filter out deleted and hidden tasks
      if (task.deleted_at || task.hidden) return false;
      
      const matchesPortco = !filterPortco || 
        (task.portco_name?.toLowerCase().includes(filterPortco.toLowerCase()));
      const matchesAssignee = !filterAssignee || 
        (task.assigned_to_name?.toLowerCase().includes(filterAssignee.toLowerCase()));
      return matchesPortco && matchesAssignee;
    });
  }, [tasks, filterPortco, filterAssignee]);

  const clearFilters = () => {
    setFilterPortco("");
    setFilterAssignee("");
  };

  async function loadTasks() {
    try {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTasks((data || []) as Task[]);
    } catch (error) {
      console.error("Error loading tasks:", error);
      toast({
        title: "Error",
        description: "Failed to load tasks",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveTask(null);

    if (!over) return;

    const taskId = active.id as string;
    const newStatus = over.id as TaskStatus;
    const task = tasks.find((t) => t.id === taskId);

    if (!task || task.status === newStatus) return;

    // Update timestamps based on status
    const updates: Partial<Task> = { status: newStatus };
    
    if (newStatus === "IN_PROGRESS" && !task.in_progress_at) {
      updates.in_progress_at = new Date().toISOString();
    } else if (newStatus === "COMPLETED" && !task.completed_at) {
      updates.completed_at = new Date().toISOString();
    }

    try {
      const { error } = await supabase
        .from("tasks")
        .update(updates)
        .eq("id", taskId);

      if (error) throw error;

      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, ...updates } : t))
      );

      toast({
        title: "Task updated",
        description: `Moved to ${COLUMN_CONFIG.find((c) => c.id === newStatus)?.title}`,
      });
    } catch (error) {
      console.error("Error updating task:", error);
      toast({
        title: "Error",
        description: "Failed to update task",
        variant: "destructive",
      });
    }
  }

  function handleDragStart(event: DragStartEvent) {
    const task = tasks.find((t) => t.id === event.active.id);
    setActiveTask(task || null);
  }

  async function handleDeleteTask(taskId: string) {
    try {
      // Soft delete - set deleted_at timestamp
      const { error } = await supabase
        .from("tasks")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", taskId);

      if (error) throw error;

      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setEditingTask(null);
      setTaskToDelete(null);

      toast({
        title: "Task deleted",
        description: "Task has been moved to accomplished tasks",
      });
    } catch (error) {
      console.error("Error deleting task:", error);
      toast({
        title: "Error",
        description: "Failed to delete task",
        variant: "destructive",
      });
    }
  }

  async function handleHideTask(taskId: string) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    if (task.status !== "COMPLETED") {
      toast({
        title: "Cannot hide task",
        description: "Only completed tasks can be hidden",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("tasks")
        .update({ hidden: true })
        .eq("id", taskId);

      if (error) throw error;

      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, hidden: true } : t))
      );

      toast({
        title: "Task hidden",
        description: "Task has been moved to accomplished tasks",
      });
    } catch (error) {
      console.error("Error hiding task:", error);
      toast({
        title: "Error",
        description: "Failed to hide task",
        variant: "destructive",
      });
    }
  }

  async function handleUpdateTask(task: Task) {
    try {
      const { error } = await supabase
        .from("tasks")
        .update({
          title: task.title,
          description: task.description,
          priority: task.priority,
          assigned_to_name: task.assigned_to_name,
          portco_name: task.portco_name,
          due_date: task.due_date,
        })
        .eq("id", task.id);

      if (error) throw error;

      setTasks((prev) => prev.map((t) => (t.id === task.id ? task : t)));
      setEditingTask(null);

      toast({
        title: "Task updated",
        description: "Changes saved successfully",
      });
    } catch (error) {
      console.error("Error updating task:", error);
      toast({
        title: "Error",
        description: "Failed to update task",
        variant: "destructive",
      });
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-lg text-muted-foreground">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-card px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Task Board</h1>
            <p className="text-sm text-muted-foreground">
              Manage your team's workflow
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAccomplishedDialogOpen(true)}
              className="px-3"
            >
              <Archive className="mr-2 h-4 w-4" />
              Accomplished Tasks
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="px-3">
                  <Filter className="mr-2 h-4 w-4" />
                  Filters
                  {(filterPortco || filterAssignee) && (
                    <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                      {(filterPortco ? 1 : 0) + (filterAssignee ? 1 : 0)}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80" align="end">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold">Filters</h4>
                    {(filterPortco || filterAssignee) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearFilters}
                      >
                        <X className="mr-1 h-3 w-3" />
                        Clear
                      </Button>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="filter-portco">PortCo Name</Label>
                    <Input
                      id="filter-portco"
                      placeholder="Filter by company..."
                      value={filterPortco}
                      onChange={(e) => setFilterPortco(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="filter-assignee">Assigned To</Label>
                    <Input
                      id="filter-assignee"
                      placeholder="Filter by person..."
                      value={filterAssignee}
                      onChange={(e) => setFilterAssignee(e.target.value)}
                    />
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            <ThemeToggle />
            <Button onClick={() => setIsCreateDialogOpen(true)} size="sm" className="px-3">
              <Plus className="mr-2 h-4 w-4" />
              New Task
            </Button>
          </div>
        </div>
      </header>

      {/* Kanban Board */}
      <div className="flex-1 overflow-hidden p-6">
        <DndContext
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid h-full grid-cols-3 gap-6">
            {COLUMN_CONFIG.map((column) => {
              const columnTasks = filteredTasks.filter((t) => t.status === column.id);
              return (
                <KanbanColumn
                  key={column.id}
                  id={column.id}
                  title={column.title}
                  tasks={columnTasks}
                  color={column.color}
                  onTaskEdit={setEditingTask}
                  onTaskDelete={setTaskToDelete}
                  onTaskHide={handleHideTask}
                />
              );
            })}
          </div>

          <DragOverlay>
            {activeTask && (
              <TaskCard 
                task={activeTask} 
                isDragging 
                onEdit={() => {}}
                onDelete={() => {}}
              />
            )}
          </DragOverlay>
        </DndContext>
      </div>

      <CreateTaskDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onTaskCreated={loadTasks}
      />

      {editingTask && (
        <EditTaskDialog
          task={editingTask}
          open={!!editingTask}
          onOpenChange={(open) => !open && setEditingTask(null)}
          onTaskUpdated={handleUpdateTask}
          onTaskDeleted={() => setTaskToDelete(editingTask.id)}
        />
      )}

      <AccomplishedTasksDialog
        open={isAccomplishedDialogOpen}
        onOpenChange={setIsAccomplishedDialogOpen}
      />

      <AlertDialog open={!!taskToDelete} onOpenChange={(open) => !open && setTaskToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this task? It will be moved to accomplished tasks and can be viewed there.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => taskToDelete && handleDeleteTask(taskToDelete)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
