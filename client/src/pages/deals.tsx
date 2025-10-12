import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Plus, DollarSign, TrendingUp } from "lucide-react";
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

export default function Deals() {
  const [open, setOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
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

  const getStageColor = (stage: string) => {
    const colors: Record<string, string> = {
      lead: 'bg-muted text-muted-foreground',
      qualified: 'bg-chart-3/20 text-chart-3',
      proposal: 'bg-chart-4/20 text-chart-4',
      negotiation: 'bg-chart-1/20 text-chart-1',
      closed: 'bg-chart-2/20 text-chart-2',
    };
    return colors[stage] || colors.lead;
  };

  const dealsByStage = {
    lead: deals?.filter(d => d.stage === 'lead' && d.status === 'open') || [],
    qualified: deals?.filter(d => d.stage === 'qualified' && d.status === 'open') || [],
    proposal: deals?.filter(d => d.stage === 'proposal' && d.status === 'open') || [],
    negotiation: deals?.filter(d => d.stage === 'negotiation' && d.status === 'open') || [],
  };

  return (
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

      <div className="grid gap-4 lg:grid-cols-4">
        {Object.entries(dealsByStage).map(([stage, stageDeals]) => (
          <div key={stage} className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-medium capitalize">{stage}</h3>
              <Badge variant="secondary">{stageDeals.length}</Badge>
            </div>
            <div className="space-y-2">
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
                  <Card key={deal.id} className="hover-elevate" data-testid={`card-deal-${deal.id}`}>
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
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
