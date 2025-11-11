import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Task } from "./KanbanBoard";
import { format, subMonths, subYears } from "date-fns";
import { Calendar, User, CheckCircle2, Trash2, Filter, Search } from "lucide-react";
import { Badge } from "./ui/badge";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Input } from "./ui/input";
import { Button } from "./ui/button";

interface AccomplishedTasksDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PRIORITY_CONFIG = {
  HIGH: { label: "High", className: "bg-[hsl(var(--priority-high))]" },
  MEDIUM: { label: "Medium", className: "bg-[hsl(var(--priority-medium))]" },
  LOW: { label: "Low", className: "bg-[hsl(var(--priority-low))]" },
};

type TimelineFilter = "2months" | "quarter" | "year" | "2years" | "3years";

export function AccomplishedTasksDialog({
  open,
  onOpenChange,
}: AccomplishedTasksDialogProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [timelineFilter, setTimelineFilter] = useState<TimelineFilter>("2months");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (open) {
      loadAccomplishedTasks();
    }
  }, [open, timelineFilter]);

  // Filter tasks based on search query
  const filteredTasks = tasks.filter((task) => {
    if (!searchQuery) return true;
    
    const searchLower = searchQuery.toLowerCase();
    return (
      task.title.toLowerCase().includes(searchLower) ||
      task.description?.toLowerCase().includes(searchLower) ||
      task.portco_name?.toLowerCase().includes(searchLower) ||
      task.assigned_to_name?.toLowerCase().includes(searchLower)
    );
  });

  async function loadAccomplishedTasks() {
    try {
      setLoading(true);
      
      // Calculate date filter based on timeline
      let dateThreshold: Date;
      const now = new Date();
      
      switch (timelineFilter) {
        case "2months":
          dateThreshold = subMonths(now, 2);
          break;
        case "quarter":
          dateThreshold = subMonths(now, 3);
          break;
        case "year":
          dateThreshold = subYears(now, 1);
          break;
        case "2years":
          dateThreshold = subYears(now, 2);
          break;
        case "3years":
          dateThreshold = subYears(now, 3);
          break;
        default:
          dateThreshold = subMonths(now, 2);
      }
      
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .or("hidden.eq.true,deleted_at.not.is.null")
        .gte("created_at", dateThreshold.toISOString())
        .order("updated_at", { ascending: false });

      if (error) throw error;
      setTasks((data || []) as Task[]);
    } catch (error) {
      console.error("Error loading accomplished tasks:", error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] max-w-3xl overflow-hidden">
        <DialogHeader>
          <DialogTitle>Accomplished Tasks</DialogTitle>
          <DialogDescription>
            View all completed and deleted tasks
          </DialogDescription>
        </DialogHeader>

        {/* Filters */}
        <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row">
          <div className="flex flex-1 items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSearchQuery("")}
                className="h-9 px-2"
              >
                Clear
              </Button>
            )}
          </div>
          
          <Select value={timelineFilter} onValueChange={(value) => setTimelineFilter(value as TimelineFilter)}>
            <SelectTrigger className="h-9 w-[200px]">
              <Filter className="mr-2 h-4 w-4" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2months">Last 2 Months</SelectItem>
              <SelectItem value="quarter">Last Quarter</SelectItem>
              <SelectItem value="year">Last Year</SelectItem>
              <SelectItem value="2years">Last 2 Years</SelectItem>
              <SelectItem value="3years">Last 3 Years</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="overflow-y-auto pr-2" style={{ maxHeight: "calc(80vh - 220px)" }}>
          {loading ? (
            <div className="py-8 text-center text-muted-foreground">
              Loading tasks...
            </div>
          ) : filteredTasks.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              {searchQuery || timelineFilter !== "2months" 
                ? "No tasks found matching your filters" 
                : "No accomplished tasks yet"}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTasks.map((task) => {
                const priorityConfig = PRIORITY_CONFIG[task.priority as keyof typeof PRIORITY_CONFIG];
                const isDeleted = !!task.deleted_at;
                
                return (
                  <div
                    key={task.id}
                    className="rounded-lg border bg-card p-4 shadow-sm"
                  >
                    {/* Status Badge */}
                    <div className="mb-2 flex items-center gap-2">
                      {isDeleted ? (
                        <Badge variant="destructive" className="gap-1">
                          <Trash2 className="h-3 w-3" />
                          Deleted
                        </Badge>
                      ) : (
                        <Badge className="gap-1 bg-green-600 hover:bg-green-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Hidden
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {isDeleted
                          ? format(new Date(task.deleted_at!), "MMM d, yyyy")
                          : format(new Date(task.updated_at), "MMM d, yyyy")}
                      </span>
                    </div>

                    {/* Title and Priority */}
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <h4 className="flex-1 font-semibold leading-tight">
                        {task.title}
                      </h4>
                      <Badge className={cn("text-white", priorityConfig.className)}>
                        {priorityConfig.label}
                      </Badge>
                    </div>

                    {/* Description */}
                    {task.description && (
                      <p className="mb-3 text-sm text-muted-foreground">
                        {task.description}
                      </p>
                    )}

                    {/* Metadata */}
                    <div className="space-y-2">
                      {task.portco_name && (
                        <div className="text-xs font-medium text-primary">
                          {task.portco_name}
                        </div>
                      )}
                      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                        {task.assigned_to_name && (
                          <div className="flex items-center gap-1">
                            <User className="h-3.5 w-3.5" />
                            <span>{task.assigned_to_name}</span>
                          </div>
                        )}
                        {task.due_date && (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            <span>Due: {format(new Date(task.due_date), "MMM d")}</span>
                          </div>
                        )}
                        {task.completed_at && (
                          <div className="flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>
                              Completed: {format(new Date(task.completed_at), "MMM d")}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
