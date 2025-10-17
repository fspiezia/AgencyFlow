import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, DollarSign, TrendingUp, LayoutGrid, List, Filter, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Deal, Contact, Company, InsertDeal } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDealSchema } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CSVUpload } from "@/components/csv-upload";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  useSensor,
  useSensors,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
} from "@dnd-kit/core";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";

type ViewMode = "kanban" | "row";
type StatusFilter = "all" | "open" | "won" | "lost";
type TimeFilter = "all" | "today" | "week" | "month";

function DraggableDealCard({ deal, contacts }: { deal: Deal; contacts: Contact[] | undefined }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: deal.id,
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    opacity: isDragging ? 0.5 : undefined,
  } : undefined;

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <Card className="hover-elevate cursor-move" data-testid={`card-deal-${deal.id}`}>
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-medium">{deal.title}</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-2 space-y-2">
          {deal.value && (
            <div className="flex items-center gap-2 text-sm font-medium text-chart-2">
              <DollarSign className="h-3 w-3" />
              {(deal.value / 100).toLocaleString()}
            </div>
          )}
          <div className="flex items-center gap-2">
            {deal.source && (
              <Badge variant="outline" className="text-xs capitalize">
                {deal.source.replace('_', ' ')}
              </Badge>
            )}
            {deal.probability !== null && (
              <Badge variant="secondary" className="text-xs">
                <TrendingUp className="h-3 w-3 mr-1" />
                {deal.probability}%
              </Badge>
            )}
          </div>
          {deal.contactId && (
            <p className="text-xs text-muted-foreground">
              {contacts?.find(c => c.id === deal.contactId)?.name}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function DroppableColumn({ id, title, count, children }: { id: string; title: string; count: number; children: React.ReactNode }) {
  const { setNodeRef } = useDroppable({ id });

  return (
    <div ref={setNodeRef} className="space-y-3 min-h-[200px]">
      <div className="flex items-center justify-between">
        <h3 className="font-medium capitalize">{title}</h3>
        <Badge variant="secondary">{count}</Badge>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function DroppableWinLost({ id, label, icon, variant }: { id: string; label: string; icon: React.ReactNode; variant: "won" | "lost" }) {
  const { setNodeRef, isOver } = useDroppable({ id });

  const baseClass = variant === "won"
    ? "border-primary bg-primary/5 text-primary hover:bg-primary/10"
    : "border-destructive bg-destructive/5 text-destructive hover:bg-destructive/10";

  const overClass = isOver ? (variant === "won" ? "bg-primary/20" : "bg-destructive/20") : "";

  return (
    <div
      ref={setNodeRef}
      className={`p-4 border-2 border-dashed rounded-lg flex items-center justify-center gap-2 font-medium transition-colors ${baseClass} ${overClass}`}
      data-testid={`dropzone-${id}`}
    >
      {icon}
      {label}
    </div>
  );
}

export default function Deals() {
  const [open, setOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("kanban");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("open");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const { toast } = useToast();

  const { data: deals, isLoading } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });

  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const { data: companies } = useQuery<Company[]>({
    queryKey: ["/api/companies"],
  });

  const form = useForm<InsertDeal>({
    resolver: zodResolver(insertDealSchema),
    defaultValues: {
      title: "",
      contactId: "",
      companyId: "",
      value: 0,
      source: "cold_email",
      status: "open",
      stage: "lead",
      probability: 50,
      notes: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertDeal) => {
      const cleanData = {
        ...data,
        contactId: data.contactId || null,
        companyId: data.companyId || null,
        value: Math.round(Number(data.value) * 100),
      };
      return await apiRequest("POST", "/api/deals", cleanData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      setOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Deal created successfully",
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

  const updateStageMutation = useMutation({
    mutationFn: async ({ dealId, stage }: { dealId: string; stage: string }) => {
      return await apiRequest("PATCH", `/api/deals/${dealId}/stage`, { stage });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ dealId, status }: { dealId: string; status: string }) => {
      return await apiRequest("PATCH", `/api/deals/${dealId}/status`, { status });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/deals"] });
      toast({
        title: "Success",
        description: `Deal marked as ${variables.status}`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over) {
      setActiveDeal(null);
      return;
    }

    const dealId = active.id as string;
    const targetId = over.id as string;

    // Handle Win/Lost drop zones
    if (targetId === "won" || targetId === "lost") {
      updateStatusMutation.mutate({ dealId, status: targetId });
      setActiveDeal(null);
      return;
    }

    // Handle stage columns
    const stages = ["lead", "qualified", "proposal", "negotiation"];
    if (stages.includes(targetId)) {
      const currentDeal = deals?.find(d => d.id === dealId);
      if (currentDeal && currentDeal.stage !== targetId) {
        updateStageMutation.mutate({ dealId, stage: targetId });
      }
    }

    setActiveDeal(null);
  };

  // Filter deals based on status and time
  const filteredDeals = deals?.filter(deal => {
    // Status filter
    if (statusFilter === "open" && deal.status !== "open") return false;
    if (statusFilter === "won" && deal.status !== "won") return false;
    if (statusFilter === "lost" && deal.status !== "lost") return false;

    // Time filter
    if (timeFilter !== "all") {
      const dealDate = new Date(deal.createdAt);
      const now = new Date();
      
      if (timeFilter === "today") {
        return dealDate.toDateString() === now.toDateString();
      } else if (timeFilter === "week") {
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        return dealDate >= weekAgo;
      } else if (timeFilter === "month") {
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        return dealDate >= monthAgo;
      }
    }

    return true;
  }) || [];

  const dealsByStage = {
    lead: filteredDeals.filter(d => d.stage === 'lead' && d.status === 'open'),
    qualified: filteredDeals.filter(d => d.stage === 'qualified' && d.status === 'open'),
    proposal: filteredDeals.filter(d => d.stage === 'proposal' && d.status === 'open'),
    negotiation: filteredDeals.filter(d => d.stage === 'negotiation' && d.status === 'open'),
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={(event) => {
        const deal = deals?.find(d => d.id === event.active.id);
        setActiveDeal(deal || null);
      }}
      onDragEnd={handleDragEnd}
    >
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-semibold mb-2" data-testid="text-deals-title">Deals</h1>
            <p className="text-muted-foreground">Track your sales pipeline and opportunities</p>
          </div>
          <div className="flex items-center gap-2">
            <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" data-testid="button-import-deals">
                  Import CSV
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl">
                <CSVUpload 
                  type="deals" 
                  onSuccess={() => {
                    setUploadOpen(false);
                    toast({
                      title: "Success",
                      description: "Deals imported successfully",
                    });
                  }} 
                />
              </DialogContent>
            </Dialog>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-deal">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Deal
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add New Deal</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit((data) => createMutation.mutate(data))} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Deal Title *</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-deal-title" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="contactId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Contact</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                              <FormControl>
                                <SelectTrigger data-testid="select-deal-contact">
                                  <SelectValue placeholder="Select contact" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {contacts?.map((contact) => (
                                  <SelectItem key={contact.id} value={contact.id}>
                                    {contact.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="companyId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Company</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value || ""}>
                              <FormControl>
                                <SelectTrigger data-testid="select-deal-company">
                                  <SelectValue placeholder="Select company" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {companies?.map((company) => (
                                  <SelectItem key={company.id} value={company.id}>
                                    {company.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="value"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Value ($)</FormLabel>
                            <FormControl>
                              <Input type="number" {...field} onChange={e => field.onChange(e.target.value)} data-testid="input-deal-value" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="stage"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Stage *</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-deal-stage">
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="lead">Lead</SelectItem>
                                <SelectItem value="qualified">Qualified</SelectItem>
                                <SelectItem value="proposal">Proposal</SelectItem>
                                <SelectItem value="negotiation">Negotiation</SelectItem>
                                <SelectItem value="closed">Closed</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="probability"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Probability (%)</FormLabel>
                            <FormControl>
                              <Input type="number" min="0" max="100" {...field} onChange={e => field.onChange(Number(e.target.value))} data-testid="input-deal-probability" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="source"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Source *</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-deal-source">
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="cold_email">Cold Email</SelectItem>
                              <SelectItem value="inbound">Inbound</SelectItem>
                              <SelectItem value="previous_client">Previous Client</SelectItem>
                              <SelectItem value="referral">Referral</SelectItem>
                              <SelectItem value="network">Network</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Notes</FormLabel>
                          <FormControl>
                            <Textarea {...field} value={field.value || ""} data-testid="input-deal-notes" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-deal">
                        {createMutation.isPending ? "Saving..." : "Save Deal"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* View Toggle and Filters */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "kanban" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("kanban")}
              data-testid="button-view-kanban"
            >
              <LayoutGrid className="h-4 w-4 mr-2" />
              Kanban
            </Button>
            <Button
              variant={viewMode === "row" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("row")}
              data-testid="button-view-row"
            >
              <List className="h-4 w-4 mr-2" />
              Row
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
              <SelectTrigger className="w-[140px]" data-testid="select-status-filter">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="won">Won</SelectItem>
                <SelectItem value="lost">Lost</SelectItem>
              </SelectContent>
            </Select>

            <Select value={timeFilter} onValueChange={(v) => setTimeFilter(v as TimeFilter)}>
              <SelectTrigger className="w-[140px]" data-testid="select-time-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {viewMode === "kanban" ? (
          <>
            {/* Kanban Board */}
            <div className="grid gap-4 lg:grid-cols-4">
              {Object.entries(dealsByStage).map(([stage, stageDeals]) => (
                <DroppableColumn key={stage} id={stage} title={stage} count={stageDeals.length}>
                  {isLoading ? (
                    <>
                      <Skeleton className="h-24 w-full" />
                      <Skeleton className="h-24 w-full" />
                    </>
                  ) : stageDeals.length === 0 ? (
                    <Card className="bg-muted/50">
                      <CardContent className="p-6 text-center text-sm text-muted-foreground">
                        No deals
                      </CardContent>
                    </Card>
                  ) : (
                    stageDeals.map((deal) => (
                      <DraggableDealCard key={deal.id} deal={deal} contacts={contacts} />
                    ))
                  )}
                </DroppableColumn>
              ))}
            </div>

            {/* Win/Lost Drop Zones - Only show during drag */}
            {activeDeal && (
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <DroppableWinLost
                  id="won"
                  label="Won - Drop here to mark as won"
                  icon={<Trophy className="h-5 w-5" />}
                  variant="won"
                />
                <DroppableWinLost
                  id="lost"
                  label="Lost - Drop here to mark as lost"
                  icon={<X className="h-5 w-5" />}
                  variant="lost"
                />
              </div>
            )}
          </>
        ) : (
          /* Row View */
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Stage</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={7}>
                        <Skeleton className="h-12 w-full" />
                      </TableCell>
                    </TableRow>
                  ) : filteredDeals.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground">
                        No deals found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDeals.map((deal) => (
                      <TableRow key={deal.id} data-testid={`row-deal-${deal.id}`}>
                        <TableCell className="font-medium">{deal.title}</TableCell>
                        <TableCell>
                          {deal.value ? `$${(deal.value / 100).toLocaleString()}` : '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">
                            {deal.stage}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              deal.status === "won" ? "default" : 
                              deal.status === "lost" ? "destructive" : 
                              "outline"
                            }
                            className="capitalize"
                          >
                            {deal.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="capitalize">
                          {deal.source?.replace('_', ' ') || '-'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {format(new Date(deal.createdAt), 'MMM d, yyyy')}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {format(new Date(deal.updatedAt), 'MMM d, yyyy')}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>

      <DragOverlay>
        {activeDeal ? (
          <Card className="cursor-move opacity-80" data-testid={`overlay-deal-${activeDeal.id}`}>
            <CardHeader className="p-4 pb-2">
              <CardTitle className="text-sm font-medium">{activeDeal.title}</CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-2 space-y-2">
              {activeDeal.value && (
                <div className="flex items-center gap-2 text-sm font-medium text-chart-2">
                  <DollarSign className="h-3 w-3" />
                  {(activeDeal.value / 100).toLocaleString()}
                </div>
              )}
            </CardContent>
          </Card>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
