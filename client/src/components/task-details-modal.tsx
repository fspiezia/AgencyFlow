import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { EditableText } from "@/components/editable-text";
import { Calendar, User, MessageSquare, Clock } from "lucide-react";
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
      return apiRequest(`/api/tasks/${task?.id}`, {
        method: "PATCH",
        body: JSON.stringify({ [field]: value }),
        headers: { "Content-Type": "application/json" },
      });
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
      return apiRequest(`/api/tasks/${task?.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ taskId: task?.id, content }),
        headers: { "Content-Type": "application/json" },
      });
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
          {/* Task Metadata */}
          <div className="flex flex-wrap gap-3">
            <Badge
              variant="outline"
              className={`capitalize ${getPriorityColor(task.priority)}`}
              data-testid="badge-priority"
            >
              {task.priority || "medium"} priority
            </Badge>
            <Badge variant="secondary" className="capitalize" data-testid="badge-status">
              {task.status.replace("_", " ")}
            </Badge>
            {task.dueDate && (
              <Badge variant="outline" className="gap-1" data-testid="badge-due-date">
                <Calendar className="h-3 w-3" />
                {format(new Date(task.dueDate), "MMM d, yyyy")}
              </Badge>
            )}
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

          {/* Assigned User */}
          {task.assignedUserId && (
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">Assigned to task owner</span>
            </div>
          )}

          {/* Linked Items */}
          {(task.contactId || task.dealId || task.projectId) && (
            <div>
              <h3 className="text-sm font-medium mb-2">Linked to</h3>
              <div className="space-y-1 text-sm text-muted-foreground">
                {task.contactId && (
                  <div data-testid="linked-contact">
                    📧 {contacts.find((c) => c.id === task.contactId)?.name}
                  </div>
                )}
                {task.dealId && (
                  <div data-testid="linked-deal">
                    💼 {deals.find((d) => d.id === task.dealId)?.title}
                  </div>
                )}
                {task.projectId && (
                  <div data-testid="linked-project">
                    📁 {projects.find((p) => p.id === task.projectId)?.name}
                  </div>
                )}
              </div>
            </div>
          )}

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
