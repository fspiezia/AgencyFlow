import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, Zap, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Automation, InsertAutomation } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertAutomationSchema } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";

export default function Automations() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const { data: automations, isLoading } = useQuery<Automation[]>({
    queryKey: ["/api/automations"],
  });

  const form = useForm<InsertAutomation>({
    resolver: zodResolver(insertAutomationSchema),
    defaultValues: {
      name: "",
      isActive: true,
      triggerType: "deal_added",
      triggerConditions: {},
      actionType: "send_email",
      actionData: {},
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertAutomation) => {
      return await apiRequest("POST", "/api/automations", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automations"] });
      setOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Automation created successfully",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => window.location.href = "/api/login", 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      return await apiRequest("PATCH", `/api/automations/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/automations"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getTriggerDescription = (automation: Automation) => {
    const conditions = automation.triggerConditions as any;
    switch (automation.triggerType) {
      case 'deal_stale':
        return `When a deal hasn't closed in ${conditions?.daysWithoutClose || 20} days`;
      case 'deal_added':
        return 'When a new deal is added';
      case 'contact_added':
        return 'When a new contact is added';
      default:
        return automation.triggerType;
    }
  };

  const getActionDescription = (automation: Automation) => {
    const actionData = automation.actionData as any;
    switch (automation.actionType) {
      case 'send_email':
        return `Send email: "${actionData?.subject || 'Follow up'}"`;
      case 'create_task':
        return `Create task: "${actionData?.taskTitle || 'Follow up'}"`;
      default:
        return automation.actionType;
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold mb-2" data-testid="text-automations-title">Automations</h1>
          <p className="text-muted-foreground">Set up workflows to automate your processes</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-automation">
              <Plus className="h-4 w-4 mr-2" />
              Add Automation
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Automation</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Automation Name *</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="e.g., Follow up on stale deals" data-testid="input-automation-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="border rounded-lg p-4 space-y-4">
                  <h3 className="font-medium">Trigger (When)</h3>
                  <FormField
                    control={form.control}
                    name="triggerType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Trigger Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-automation-trigger">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="deal_added">Deal Added</SelectItem>
                            <SelectItem value="deal_stale">Deal Hasn't Closed</SelectItem>
                            <SelectItem value="contact_added">Contact Added</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch("triggerType") === "deal_stale" && (
                    <FormField
                      control={form.control}
                      name="triggerConditions"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Days Without Close</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              value={(field.value as any)?.daysWithoutClose || 20}
                              onChange={(e) => field.onChange({ daysWithoutClose: Number(e.target.value) })}
                              data-testid="input-automation-days" 
                            />
                          </FormControl>
                          <FormDescription>
                            Trigger when a deal hasn't been closed for this many days
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                <div className="border rounded-lg p-4 space-y-4">
                  <h3 className="font-medium">Action (Then)</h3>
                  <FormField
                    control={form.control}
                    name="actionType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Action Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-automation-action">
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="send_email">Send Email</SelectItem>
                            <SelectItem value="create_task">Create Task</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch("actionType") === "send_email" && (
                    <FormField
                      control={form.control}
                      name="actionData"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email Details</FormLabel>
                          <FormControl>
                            <div className="space-y-2">
                              <Input 
                                placeholder="Email subject"
                                value={(field.value as any)?.subject || ""}
                                onChange={(e) => field.onChange({ 
                                  ...(field.value as any || {}), 
                                  subject: e.target.value 
                                })}
                                data-testid="input-automation-email-subject"
                              />
                              <Textarea 
                                placeholder="Email body"
                                value={(field.value as any)?.body || ""}
                                onChange={(e) => field.onChange({ 
                                  ...(field.value as any || {}), 
                                  body: e.target.value 
                                })}
                                data-testid="input-automation-email-body"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {form.watch("actionType") === "create_task" && (
                    <FormField
                      control={form.control}
                      name="actionData"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Task Details</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Task title"
                              value={(field.value as any)?.taskTitle || ""}
                              onChange={(e) => field.onChange({ 
                                ...(field.value as any || {}), 
                                taskTitle: e.target.value 
                              })}
                              data-testid="input-automation-task-title"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Active</FormLabel>
                        <FormDescription>
                          Start this automation immediately after creation
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-automation-active"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-automation">
                    {createMutation.isPending ? "Creating..." : "Create Automation"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : automations?.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Zap className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground mb-4">No automations yet</p>
            <Button onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Automation
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {automations?.map((automation) => (
            <Card key={automation.id} className="hover-elevate" data-testid={`card-automation-${automation.id}`}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <Zap className={`h-5 w-5 mt-0.5 ${automation.isActive ? 'text-chart-4' : 'text-muted-foreground'}`} />
                    <div className="flex-1">
                      <CardTitle className="text-base">{automation.name}</CardTitle>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant={automation.isActive ? 'default' : 'secondary'}>
                          {automation.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        {automation.lastRunAt && (
                          <span className="text-xs text-muted-foreground">
                            Last run: {new Date(automation.lastRunAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <Switch
                    checked={automation.isActive}
                    onCheckedChange={(checked) => toggleMutation.mutate({ id: automation.id, isActive: checked })}
                    data-testid={`switch-automation-${automation.id}`}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div className="flex items-start gap-2">
                    <Play className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <div>
                      <div className="font-medium text-muted-foreground">When</div>
                      <div className="mt-1">{getTriggerDescription(automation)}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Zap className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <div>
                      <div className="font-medium text-muted-foreground">Then</div>
                      <div className="mt-1">{getActionDescription(automation)}</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
