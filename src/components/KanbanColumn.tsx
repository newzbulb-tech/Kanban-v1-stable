import { useDroppable } from "@dnd-kit/core";
import { TaskCard } from "./TaskCard";
import { Task, TaskStatus } from "./KanbanBoard";
import { cn } from "@/lib/utils";

interface KanbanColumnProps {
  id: TaskStatus;
  title: string;
  tasks: Task[];
  color: string;
  onTaskEdit: (task: Task) => void;
  onTaskDelete: (taskId: string) => void;
  onTaskHide: (taskId: string) => void;
}

export function KanbanColumn({ id, title, tasks, color, onTaskEdit, onTaskDelete, onTaskHide }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const isCompleted = id === "COMPLETED";

  return (
    <div className="flex flex-col rounded-lg border bg-card">
      {/* Column Header */}
      <div className={cn("rounded-t-lg p-4", color)}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">{title}</h3>
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-background text-xs font-medium">
            {tasks.length}
          </span>
        </div>
      </div>

      {/* Tasks Container */}
      <div
        ref={setNodeRef}
        className={cn(
          "flex-1 space-y-3 overflow-y-auto p-4",
          isOver && "bg-accent/50"
        )}
        style={{ maxHeight: "calc(100vh - 250px)" }}
      >
        {tasks.length === 0 ? (
          <div className="flex h-32 items-center justify-center rounded-lg border-2 border-dashed text-sm text-muted-foreground">
            No tasks yet
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard 
              key={task.id}
              task={task} 
              onEdit={onTaskEdit} 
              onDelete={onTaskDelete}
              onHide={isCompleted ? onTaskHide : undefined}
            />
          ))
        )}
      </div>
    </div>
  );
}
