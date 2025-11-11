import { useDraggable } from "@dnd-kit/core";
import { Task } from "./KanbanBoard";
import { Calendar, User, Edit, Trash2, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { format } from "date-fns";
import { useState } from "react";

interface TaskCardProps {
  task: Task;
  isDragging?: boolean;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onHide?: (taskId: string) => void;
}

const PRIORITY_CONFIG = {
  HIGH: { label: "High", className: "bg-[hsl(var(--priority-high))] hover:bg-[hsl(var(--priority-high))]" },
  MEDIUM: { label: "Medium", className: "bg-[hsl(var(--priority-medium))] hover:bg-[hsl(var(--priority-medium))]" },
  LOW: { label: "Low", className: "bg-[hsl(var(--priority-low))] hover:bg-[hsl(var(--priority-low))]" },
};

export function TaskCard({ task, isDragging, onEdit, onDelete, onHide }: TaskCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { attributes, listeners, setNodeRef, transform } = useDraggable({
    id: task.id,
  });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const priorityConfig = PRIORITY_CONFIG[task.priority];

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit(task);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(task.id);
  };

  const handleHide = (e: React.MouseEvent) => {
    e.stopPropagation();
    onHide?.(task.id);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={cn(
        "group relative rounded-lg border bg-card p-4 shadow-sm transition-all hover:shadow-md",
        isDragging && "opacity-50"
      )}
    >
      {/* Action Buttons - Show on Hover */}
      {isHovered && (
        <div className="absolute right-2 top-2 z-10 flex gap-1">
          {onHide && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={handleHide}
              title="Hide task"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7"
            onClick={handleEdit}
            title="Edit task"
          >
            <Edit className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-destructive hover:text-destructive"
            onClick={handleDelete}
            title="Delete task"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Created Date - Top Left */}
      <div className="mb-2 text-xs text-muted-foreground">
        Added {format(new Date(task.created_at), "MMM d, yyyy")}
      </div>

      {/* Title and Priority - Title is the drag handle */}
      <div className="mb-3 flex items-start justify-between gap-2 pr-16">
        <h4 
          {...listeners}
          className="flex-1 font-semibold leading-tight cursor-grab active:cursor-grabbing"
        >
          {task.title}
        </h4>
        <Badge className={cn("text-white", priorityConfig.className)}>
          {priorityConfig.label}
        </Badge>
      </div>

      {/* Description preview */}
      {task.description && (
        <p className="mb-3 line-clamp-2 text-sm text-muted-foreground">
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
              <span>{format(new Date(task.due_date), "MMM d")}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
