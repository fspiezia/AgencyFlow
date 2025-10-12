# Agency Hub - Comprehensive CRM & Project Management Platform

## Overview
A full-stack agency management platform built with React, Express, PostgreSQL, and integrated with Google Calendar and Gmail. The platform combines CRM functionality, project management, task tracking, calendar integration, and workflow automation for marketing and sales agencies.

## Tech Stack
- **Frontend**: React, TypeScript, Tailwind CSS, Shadcn UI, Wouter (routing), TanStack Query
- **Backend**: Express.js, Node.js
- **Database**: PostgreSQL (Neon) with Drizzle ORM
- **Auth**: Replit Auth (OpenID Connect)
- **Integrations**: Gmail API, Google Calendar API, Moneybird Accounting
- **Design System**: Linear-inspired professional UI with dark mode support

## Features

### CRM Module
- **Contacts**: Manage contacts with source tracking (LinkedIn, cold outreach, inbound, outbound, network)
- **Contact Strength**: Automatic relationship strength analysis based on email frequency and recency
- **Companies**: Track company relationships and associated contacts
- **Deals**: Pipeline management with source tracking (cold email, inbound, previous client, referral, network)
- **Deal Stages**: Lead → Qualified → Proposal → Negotiation → Closed

### Project Management
- **Client Projects**: Track service type, payment model (retainer/one-off), hours/week, start dates
- **Quarterly Projects**: Internal project planning and tracking
- **Project Status**: Active, completed, on-hold

### Task Management
- **Kanban Board**: Drag-and-drop task organization (To Do, In Progress, Done)
- **Table View**: Tabular task overview with filtering
- **Calendar View**: Task deadlines visualization
- **Cross-linking**: Connect tasks to contacts, deals, or projects
- **Priority Levels**: High, medium, low

### Calendar Integration
- **Google Calendar Sync**: Bidirectional sync with Google Calendar
- **Event Management**: Create and manage events with cross-linking
- **Task Deadlines**: Unified view of events and task due dates

### Email Integration (Gmail)
- **Email Reading**: Access email history for contact strength analysis
- **Email Sending**: Send emails directly from the platform
- **Contact Extraction**: Automatically extract contact information from emails
- **Interaction Tracking**: Record email interactions for relationship analysis

### Automation Workflows
- **Trigger Types**: Deal added, deal stale (no close after X days), contact added
- **Action Types**: Send email, create task
- **Conditional Logic**: Customizable trigger conditions
- **Active/Inactive States**: Enable/disable automations

### Accounting Integration (Moneybird)
- **Invoice Management**: Create and track invoices linked to projects/companies
- **Moneybird Sync**: Bidirectional sync with Moneybird accounting platform
- **Contact Synchronization**: Automatic contact creation in Moneybird from CRM data
- **Invoice Status**: Track draft, sent, paid, cancelled status
- **Line Items**: Support for detailed invoice line items
- **Multi-Currency**: Support for EUR and other currencies

### Dashboard
- **Key Metrics**: Active deals, pending tasks, strong contacts, won deals
- **Deal Pipeline**: Visual representation of deals by stage
- **Upcoming Events**: Calendar preview
- **Recent Activity**: Latest deal and task updates

## Database Schema

### Core Tables
- `users` - User authentication and profile (Replit Auth)
- `sessions` - Session storage (Replit Auth)
- `contacts` - Contact management with strength tracking
- `companies` - Company records
- `deals` - Sales pipeline and opportunities
- `projects` - Client and quarterly projects
- `tasks` - Task management with cross-linking
- `calendar_events` - Event tracking with Google Calendar sync
- `email_interactions` - Email history for contact strength analysis
- `automations` - Workflow automation rules
- `automation_logs` - Execution logs for automation tracking
- `invoices` - Invoice management with Moneybird integration

### Relationships
- Users → Contacts, Companies, Deals, Projects, Tasks, Calendar Events, Automations
- Contacts → Company, Deals, Tasks, Calendar Events, Email Interactions
- Deals → Contact, Company, Tasks, Calendar Events
- Projects → Company, Tasks, Calendar Events
- Tasks → Contact, Deal, Project

## Design Guidelines
- **Color Scheme**: Professional blue primary, green for success, amber for warnings, purple for automation
- **Typography**: Inter (UI), JetBrains Mono (monospace)
- **Spacing**: Consistent 4, 6, 8, 12, 16 unit spacing system
- **Components**: Shadcn UI library with custom theming
- **Dark Mode**: Full dark mode support with theme toggle
- **Responsive**: Mobile-first responsive design

## API Structure

### CRM Endpoints
- GET/POST `/api/contacts` - Contact CRUD
- GET/POST `/api/companies` - Company CRUD
- GET/POST `/api/deals` - Deal CRUD
- PATCH `/api/contacts/:id/strength` - Update contact strength

### Work Management Endpoints
- GET/POST `/api/tasks` - Task CRUD
- PATCH `/api/tasks/:id` - Update task status
- GET/POST `/api/projects` - Project CRUD

### Calendar Endpoints
- GET/POST `/api/calendar/events` - Event CRUD
- POST `/api/calendar/sync` - Sync with Google Calendar

### Email Endpoints
- GET `/api/emails` - Fetch Gmail messages
- POST `/api/emails/send` - Send email via Gmail
- POST `/api/emails/analyze` - Analyze contact strength from emails

### Automation Endpoints
- GET/POST `/api/automations` - Automation CRUD
- PATCH `/api/automations/:id` - Toggle automation active state
- GET `/api/automation-logs` - View automation execution history

### Accounting Endpoints (Moneybird)
- GET/POST `/api/invoices` - Invoice CRUD
- POST `/api/invoices/:id/sync-moneybird` - Sync invoice to Moneybird
- GET `/api/moneybird/contacts` - List Moneybird contacts
- POST `/api/moneybird/contacts` - Create Moneybird contact

### Auth Endpoints (Replit Auth)
- GET `/api/login` - Initiate login flow
- GET `/api/logout` - Logout user
- GET `/api/callback` - OAuth callback
- GET `/api/auth/user` - Get current user

## Development Workflow

### Running the Application
```bash
npm run dev  # Starts both frontend (Vite) and backend (Express)
```

### Database Management
```bash
npm run db:push  # Push schema changes to database
npm run db:push --force  # Force push schema changes
```

### Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption secret
- `REPL_ID` - Replit application ID
- `REPLIT_DOMAINS` - Allowed domains for OAuth
- `REPLIT_CONNECTORS_HOSTNAME` - Connector API hostname
- `REPL_IDENTITY` - Replit identity token
- `MONEYBIRD_API_TOKEN` - Moneybird API token for accounting integration (optional)
- `MONEYBIRD_ADMINISTRATION_ID` - Moneybird administration ID (optional)

## Recent Changes
- 2025-01-12: Initial project setup with full schema and frontend components
- 2025-01-12: Implemented CRM module (Contacts, Companies, Deals)
- 2025-01-12: Built task management with Kanban, table, and calendar views
- 2025-01-12: Added project management for client and quarterly projects
- 2025-01-12: Integrated calendar with Google Calendar sync
- 2025-01-12: Created automation builder for workflow automation
- 2025-01-12: Implemented dashboard with analytics and metrics
- 2025-01-12: Completed backend with all API endpoints and authentication
- 2025-01-12: Fixed critical security issues - added multi-tenant isolation with userId verification
- 2025-01-12: Implemented contact strength analysis feature with Gmail integration
- 2025-01-12: Verified all update/delete endpoints properly verify resource ownership
- 2025-01-12: Fixed all POST endpoints to inject userId after validation (prevents Zod stripping); added numeric coercion (z.coerce.number) for HTML number inputs
- 2025-01-12: **Moneybird Accounting Integration Complete** - Added invoices table, Moneybird API client, invoice CRUD endpoints, sync functionality with proper contact email lookup, date/amount coercion for HTML inputs, and comprehensive e2e testing

## User Preferences
- Professional Linear-inspired design aesthetic
- Focus on data clarity and actionable insights
- Cross-linking between all entities (contacts, deals, tasks, projects)
- Contact strength analysis based on email interactions
- Source tracking for contacts and deals to understand acquisition channels

## Architecture Decisions
- **Horizontal Layer Approach**: Built schema and all frontend components first, backend second, integration third
- **Database Choice**: PostgreSQL for robust relational data with Drizzle ORM for type safety
- **Auth Strategy**: Replit Auth for seamless authentication with Google, GitHub, X, Apple support
- **Integration Pattern**: Used Replit connectors for Gmail and Google Calendar to simplify OAuth and key management
- **State Management**: TanStack Query for server state, React hooks for local state
- **Styling Approach**: Tailwind + Shadcn for consistent, professional UI with minimal custom CSS
- **Dark Mode**: CSS variable-based theming for seamless light/dark mode switching

## Recent Updates
- 2025-01-12: **CSV/Excel Import Feature Complete** - Added CSV and Excel bulk upload for contacts, companies, and deals with comprehensive validation, error handling, and user feedback. Uses Papa Parse for CSV parsing and SheetJS (xlsx) library for Excel files (.xlsx/.xls). Key features:
  - Auto-detects file type based on extension
  - Previews parsed data before import
  - Validates data using Zod schemas
  - Returns accurate success/failure counts
  - Shows appropriate toast notifications (error/warning/success)
  - Handles optional fields gracefully (nullable source fields)
  - Fixed multiple critical bugs:
    - upsertUser now uses email as conflict target (prevents duplicate login errors)
    - Import routes inject userId after validation (not before)
    - Deals import uses correct `title` field
    - Made source fields nullable in contacts/deals schemas
    - Added null checks in frontend for source display

## Next Steps (Future Enhancements)
- Enhanced Moneybird integration: line item management UI, contact ID caching, sync status updates
- Advanced automation workflows with multi-step triggers
- Email template library with merge fields
- Detailed analytics dashboards with conversion rates
- Team collaboration features
- Time tracking for projects
- Custom reports and exports
- Mobile app (React Native)
