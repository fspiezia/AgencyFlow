import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { 
  CheckSquare, 
  FolderKanban, 
  TrendingUp, 
  Calendar as CalendarIcon,
  Target,
  Lightbulb,
  Clock,
  Users
} from "lucide-react";
import type { Task, Project, Deal } from "@shared/schema";

export default function Dashboard() {
  const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });

  const { data: projects, isLoading: projectsLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const { data: deals, isLoading: dealsLoading } = useQuery<Deal[]>({
    queryKey: ["/api/deals"],
  });

  // This Week's Priorities - Tasks due this week
  const now = new Date();
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const thisWeekTasks = tasks?.filter(task => {
    if (!task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    return dueDate >= weekStart && dueDate < weekEnd;
  }) || [];

  const todoTasks = thisWeekTasks.filter(t => t.status === 'todo');
  const inProgressTasks = thisWeekTasks.filter(t => t.status === 'in_progress');
  const doneTasks = thisWeekTasks.filter(t => t.status === 'done');

  // Active Clients/Projects
  const activeProjects = projects?.filter(p => p.status === 'active') || [];

  // KPIs
  const activeDeals = deals?.filter(d => d.status === 'open') || [];
  const activeRetainers = projects?.filter(p => p.type === 'client' && p.paymentModel === 'retainer' && p.status === 'active') || [];
  const projectsInProgress = projects?.filter(p => p.status === 'active') || [];
  const totalHoursAvailable = activeRetainers.reduce((sum, p) => sum + (p.hoursPerWeek || 0), 0);

  const kpis = [
    { 
      label: "Sales Pipeline", 
      current: activeDeals.length, 
      target: 10,
      icon: TrendingUp 
    },
    { 
      label: "Active Retainers", 
      current: activeRetainers.length, 
      target: 5,
      icon: Users 
    },
    { 
      label: "Projects in Progress", 
      current: projectsInProgress.length, 
      target: 8,
      icon: FolderKanban 
    },
    { 
      label: "Hours Available", 
      current: totalHoursAvailable, 
      target: 120,
      icon: Clock 
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold mb-1" data-testid="text-dashboard-title">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Your weekly snapshot and strategic focus</p>
      </div>

      {/* 1️⃣ This Week's Priorities */}
      <Card>
        <CardHeader className="text-[14px]">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckSquare className="h-5 w-5" />
              This Week's Priorities
            </CardTitle>
            <Link href="/tasks">
              <Button variant="outline" size="sm" data-testid="button-view-all-tasks">
                View All Tasks
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {tasksLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : thisWeekTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No tasks due this week</p>
          ) : (
            <div className="grid md:grid-cols-3 gap-4">
              {/* To Do */}
              <div>
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">To Do ({todoTasks.length})</h4>
                <div className="space-y-2">
                  {todoTasks.map(task => (
                    <div key={task.id} className="p-2 bg-card rounded-md border text-sm">
                      <div className="font-medium">{task.title}</div>
                      {task.priority && (
                        <Badge variant={task.priority === 'high' ? 'destructive' : 'secondary'} className="mt-1">
                          {task.priority}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* In Progress */}
              <div>
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">In Progress ({inProgressTasks.length})</h4>
                <div className="space-y-2">
                  {inProgressTasks.map(task => (
                    <div key={task.id} className="p-2 bg-primary/10 rounded-md border border-primary/20 text-sm">
                      <div className="font-medium">{task.title}</div>
                      {task.priority && (
                        <Badge variant={task.priority === 'high' ? 'destructive' : 'secondary'} className="mt-1">
                          {task.priority}
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Done */}
              <div>
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">Done ({doneTasks.length})</h4>
                <div className="space-y-2">
                  {doneTasks.map(task => (
                    <div key={task.id} className="p-2 bg-muted/50 rounded-md border text-sm opacity-70">
                      <div className="font-medium line-through">{task.title}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2️⃣ Active Clients / Projects */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <FolderKanban className="h-5 w-5" />
              Active Clients / Projects
            </CardTitle>
            <Link href="/projects">
              <Button variant="outline" size="sm" data-testid="button-view-all-projects">
                View All Projects
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {projectsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : activeProjects.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No active projects</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground border-b">
                    <th className="pb-2 font-medium">Client Name</th>
                    <th className="pb-2 font-medium">Service</th>
                    <th className="pb-2 font-medium">Payment Model</th>
                    <th className="pb-2 font-medium">Hours/Week</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {activeProjects.map(project => (
                    <tr key={project.id} className="border-b last:border-0 hover-elevate">
                      <td className="py-2 text-sm font-medium">{project.clientName || project.name}</td>
                      <td className="py-2 text-sm">{project.service || '-'}</td>
                      <td className="py-2 text-sm capitalize">{project.paymentModel || '-'}</td>
                      <td className="py-2 text-sm">{project.hoursPerWeek || '-'}</td>
                      <td className="py-2">
                        <Badge variant="default">{project.status}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3️⃣ KPIs Quick View */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            KPIs Quick View
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dealsLoading || projectsLoading ? (
            <div className="grid md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20 w-full" />)}
            </div>
          ) : (
            <div className="grid md:grid-cols-4 gap-4">
              {kpis.map(kpi => (
                <div key={kpi.label} className="p-3 bg-card rounded-md border">
                  <div className="flex items-center justify-between mb-2">
                    <kpi.icon className="h-4 w-4 text-primary" />
                    <span className="text-xs text-muted-foreground">Target: {kpi.target}</span>
                  </div>
                  <div className="text-2xl font-semibold">{kpi.current}</div>
                  <div className="text-xs text-muted-foreground mt-1">{kpi.label}</div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* 4️⃣ Goals & Experiments in Progress */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5" />
              Goals & Experiments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground text-center py-4">
              No active goals tracked. Consider adding a Goals database to track strategic initiatives.
            </p>
          </CardContent>
        </Card>

        {/* 5️⃣ CEO Time Blocks */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Weekly CEO Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground text-center py-4">
              Use Calendar to block focus time for strategic work
            </p>
            <Link href="/calendar">
              <Button variant="outline" size="sm" className="w-full mt-2" data-testid="button-go-to-calendar">
                Go to Calendar
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* 6️⃣ Experiments & Idea Park */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Lightbulb className="h-5 w-5" />
            Experiments & Idea Park
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            Track potential new services, low-code, AI initiatives, and growth experiments here.
            Consider adding an Ideas database to capture and evaluate opportunities.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
