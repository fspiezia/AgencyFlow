import { Button } from "@/components/ui/button";
import { LayoutDashboard, Users, CheckSquare, Calendar, Zap, Mail } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-semibold text-foreground mb-4" data-testid="text-landing-title">
            Agency Hub
          </h1>
          <p className="text-xl text-muted-foreground mb-8" data-testid="text-landing-subtitle">
            Your all-in-one platform for CRM, project management, and task tracking
          </p>
          <Button 
            size="lg" 
            onClick={() => window.location.href = '/api/login'}
            data-testid="button-login"
          >
            Get Started
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
          <div className="p-6 rounded-lg border bg-card hover-elevate">
            <LayoutDashboard className="h-10 w-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Unified Dashboard</h3>
            <p className="text-sm text-muted-foreground">
              Get a complete overview of your deals, tasks, and project status in one place
            </p>
          </div>

          <div className="p-6 rounded-lg border bg-card hover-elevate">
            <Users className="h-10 w-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Smart CRM</h3>
            <p className="text-sm text-muted-foreground">
              Track contacts, companies, and deals with intelligent relationship strength analysis
            </p>
          </div>

          <div className="p-6 rounded-lg border bg-card hover-elevate">
            <CheckSquare className="h-10 w-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Task Management</h3>
            <p className="text-sm text-muted-foreground">
              Kanban boards, table views, and calendar integration for seamless task tracking
            </p>
          </div>

          <div className="p-6 rounded-lg border bg-card hover-elevate">
            <Calendar className="h-10 w-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Calendar Sync</h3>
            <p className="text-sm text-muted-foreground">
              Connect with Google Calendar and manage events alongside your tasks
            </p>
          </div>

          <div className="p-6 rounded-lg border bg-card hover-elevate">
            <Mail className="h-10 w-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Email Integration</h3>
            <p className="text-sm text-muted-foreground">
              Read and send emails, automatically extract contact information
            </p>
          </div>

          <div className="p-6 rounded-lg border bg-card hover-elevate">
            <Zap className="h-10 w-10 text-primary mb-4" />
            <h3 className="text-lg font-semibold mb-2">Automations</h3>
            <p className="text-sm text-muted-foreground">
              Set up workflows to automatically follow up on deals and contacts
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
