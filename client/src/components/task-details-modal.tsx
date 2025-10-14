import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EditableText } from "@/components/editable-text";
import { Calendar, User, MessageSquare, Clock, X } from "lucide-react";
import { Task, TaskComment, User as UserType } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface TaskDetailsModalProps {
  task: Task | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contacts?: Array<{ id: string; name: string }>;
  deals?: Array<{ id: string; title: string }>;
  projects?: Array<{ id: string; name: string }>;
}

export function TaskDetailsModal({
  task,
  open,
  onOpenChange,
  contacts = [],
  deals = [],
  projects = [],
}: TaskDetailsModalProps) {
  const { toast } = useToast();
  const [commentText, setCommentText] = useState("");

  const { data: comments, isLoading: commentsLoading } = useQuery<TaskComment[]>({
    queryKey: ["/api/tasks", task?.id, "comments"],
    enabled: !!task?.id && open,
  });

  const { data: currentUser } = useQuery<UserType>({
    queryKey: ["/api/auth/user"],
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ field, value }: { field: string; value: any }) => {
      return apiRequest("PATCH", `/api/tasks/${task?.id}`, { [field]: value });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Task updated",
        description: "Your changes have been saved",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update task",
        variant: "destructive",
      });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest("POST", `/api/tasks/${task?.id}/comments`, { taskId: task?.id, content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", task?.id, "comments"] });
      setCommentText("");
      toast({
        title: "Comment added",
        description: "Your comment has been posted",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add comment",
        variant: "destructive",
      });
    },
  });

  if (!task) return null;

  const handleSaveTitle = (newTitle: string) => {
    updateTaskMutation.mutate({ field: "title", value: newTitle });
  };

  const handleSaveDescription = (newDescription: string) => {
    updateTaskMutation.mutate({ field: "description", value: newDescription });
  };

  const handleAddComment = () => {
    if (commentText.trim()) {
      addCommentMutation.mutate(commentText);
    }
  };

  const getPriorityColor = (priority: string | null) => {
    switch (priority) {
      case "high":
        return "text-destructive border-destructive";
      case "medium":
        return "text-amber-600 dark:text-amber-500 border-amber-600 dark:border-amber-500";
      case "low":
        return "text-muted-foreground";
      default:
        return "text-muted-foreground";
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="task-details-modal">
        <DialogHeader>
          <EditableText
            value={task.title}
            onSave={handleSaveTitle}
            className="text-xl font-semibold"
            inputClassName="text-xl font-semibold"
            data-testid="editable-task-title"
          />
        </DialogHeader>

        <div className="space-y-6">
          {/* Task Metadata - Editable Fields */}
          <div className="grid grid-cols-2 gap-4">
            {/* Status */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Status</label>
              <Select
                value={task.status}
                onValueChange={(value) => updateTaskMutation.mutate({ field: "status", value })}
              >
                <SelectTrigger data-testid="select-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Priority */}
            <div>
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Priority</label>
              <Select
                value={task.priority || "medium"}
                onValueChange={(value) => updateTaskMutation.mutate({ field: "priority", value })}
              >
                <SelectTrigger data-testid="select-priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Due Date */}
            <div className="col-span-2">
              <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Due Date</label>
              <Input
                type="datetime-local"
                value={task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : ""}
                onChange={(e) => {
                  const value = e.target.value ? new Date(e.target.value).toISOString() : null;
                  updateTaskMutation.mutate({ field: "dueDate", value });
                }}
                data-testid="input-due-date"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-sm font-medium mb-2">Description</h3>
            <EditableText
              value={task.description || ""}
              onSave={handleSaveDescription}
              multiline
              placeholder="Add a description..."
              className="text-sm text-muted-foreground"
              readOnlyClassName="min-h-[60px]"
              data-testid="editable-task-description"
            />
          </div>

          {/* Linked Items - Editable */}
          <div>
            <h3 className="text-sm font-medium mb-3">Linked Items</h3>
            <div className="grid grid-cols-3 gap-4">
              {/* Contact */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Contact</label>
                <Select
                  value={task.contactId || "none"}
                  onValueChange={(value) => {
                    updateTaskMutation.mutate({ field: "contactId", value: value === "none" ? null : value });
                  }}
                >
                  <SelectTrigger data-testid="select-contact">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {contacts.map((contact) => (
                      <SelectItem key={contact.id} value={contact.id}>
                        {contact.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Deal */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Deal</label>
                <Select
                  value={task.dealId || "none"}
                  onValueChange={(value) => {
                    updateTaskMutation.mutate({ field: "dealId", value: value === "none" ? null : value });
                  }}
                >
                  <SelectTrigger data-testid="select-deal">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {deals.map((deal) => (
                      <SelectItem key={deal.id} value={deal.id}>
                        {deal.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Project */}
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Project</label>
                <Select
                  value={task.projectId || "none"}
                  onValueChange={(value) => {
                    updateTaskMutation.mutate({ field: "projectId", value: value === "none" ? null : value });
                  }}
                >
                  <SelectTrigger data-testid="select-project">
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <Separator />

          {/* Comments Section */}
          <div>
            <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
              <MessageSquare className="h-4 w-4" />
              Comments ({comments?.length || 0})
            </h3>

            {/* Comment Input */}
            <div className="space-y-2 mb-4">
              <Textarea
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                rows={3}
                data-testid="input-comment"
              />
              <Button
                onClick={handleAddComment}
                disabled={!commentText.trim() || addCommentMutation.isPending}
                size="sm"
                data-testid="button-add-comment"
              >
                {addCommentMutation.isPending ? "Adding..." : "Add Comment"}
              </Button>
            </div>

            {/* Comments List */}
            <div className="space-y-3">
              {commentsLoading ? (
                <p className="text-sm text-muted-foreground">Loading comments...</p>
              ) : comments?.length === 0 ? (
                <p className="text-sm text-muted-foreground">No comments yet</p>
              ) : (
                comments?.map((comment) => (
                  <div key={comment.id} className="flex gap-3" data-testid={`comment-${comment.id}`}>
                    <Avatar className="h-8 w-8">
                      <AvatarFallback>
                        {currentUser?.firstName
                          ? getInitials(`${currentUser.firstName} ${currentUser.lastName || ""}`)
                          : "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {currentUser?.firstName || "User"}
                        </span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {format(new Date(comment.createdAt), "MMM d, h:mm a")}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{comment.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
