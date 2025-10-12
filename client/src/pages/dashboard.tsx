import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Building2, Handshake, CheckSquare, TrendingUp, Calendar as CalendarIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Deal, Task, Contact, CalendarEvent } from "@shared/schema";

export default function Dashboard() {
  const { data: contacts, isLoading: contactsLoading } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });

  const { data: deals, isLoading: dealsLoading } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });

  const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });

  const { data: events, isLoading: eventsLoading } = useQuery<CalendarEvent[]>({
    queryKey: ["/api/calendar/events"],
  });

  const activeDeals = deals?.filter(d => d.status === 'open') || [];
  const wonDeals = deals?.filter(d => d.status === 'won') || [];
  const totalDealValue = activeDeals.reduce((sum, d) => sum + (d.value || 0), 0);
  const pendingTasks = tasks?.filter(t => t.status !== 'done') || [];
  const strongContacts = contacts?.filter(c => c.strength === 'strong') || [];
  const upcomingEvents = events?.filter(e => new Date(e.startTime) > new Date()).slice(0, 5) || [];

  const stats = [
    {
      title: "Active Deals",
      value: activeDeals.length,
      icon: Handshake,
      description: `$${(totalDealValue / 100).toLocaleString()} in pipeline`,
      color: "text-chart-1",
    },
    {
      title: "Pending Tasks",
      value: pendingTasks.length,
      icon: CheckSquare,
      description: `${tasks?.filter(t => t.status === 'in_progress').length || 0} in progress`,
      color: "text-chart-3",
    },
    {
      title: "Strong Contacts",
      value: strongContacts.length,
      icon: Users,
      description: `${contacts?.length || 0} total contacts`,
      color: "text-chart-2",
    },
    {
      title: "Won Deals",
      value: wonDeals.length,
      icon: TrendingUp,
      description: "This month",
      color: "text-chart-2",
    },
  ];

  const dealsByStage = [
    { stage: 'lead', count: deals?.filter(d => d.stage === 'lead' && d.status === 'open').length || 0 },
    { stage: 'qualified', count: deals?.filter(d => d.stage === 'qualified' && d.status === 'open').length || 0 },
    { stage: 'proposal', count: deals?.filter(d => d.stage === 'proposal' && d.status === 'open').length || 0 },
    { stage: 'negotiation', count: deals?.filter(d => d.stage === 'negotiation' && d.status === 'open').length || 0 },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-semibold mb-2" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-muted-foreground">Your agency overview at a glance</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} data-testid={`card-stat-${stat.title.toLowerCase().replace(' ', '-')}`}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              {contactsLoading || dealsLoading || tasksLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <>
                  <div className="text-2xl font-semibold" data-testid={`text-stat-${stat.title.toLowerCase().replace(' ', '-')}`}>
                    {stat.value}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stat.description}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Deal Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            {dealsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-8 w-full" />)}
              </div>
            ) : (
              <div className="space-y-3">
                {dealsByStage.map((item) => (
                  <div key={item.stage} className="flex items-center justify-between">
                    <span className="text-sm capitalize">{item.stage}</span>
                    <Badge variant="secondary" data-testid={`badge-stage-${item.stage}`}>
                      {item.count}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarIcon className="h-4 w-4" />
              Upcoming Events
            </CardTitle>
          </CardHeader>
          <CardContent>
            {eventsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : upcomingEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No upcoming events
              </p>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((event) => (
                  <div key={event.id} className="flex flex-col gap-1 p-2 rounded-md hover-elevate" data-testid={`event-${event.id}`}>
                    <div className="font-medium text-sm">{event.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(event.startTime).toLocaleDateString()} at{' '}
                      {new Date(event.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {dealsLoading || tasksLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {deals?.slice(0, 5).map((deal) => (
                <div key={deal.id} className="flex items-center justify-between p-2 rounded-md hover-elevate">
                  <div className="flex items-center gap-3">
                    <Handshake className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <div className="text-sm font-medium">{deal.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(deal.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <Badge variant={deal.status === 'won' ? 'default' : 'secondary'}>
                    {deal.stage}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
