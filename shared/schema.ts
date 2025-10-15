import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  date,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============= AUTH TABLES (Required for Replit Auth) =============

// Session storage table - Required for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table - Required for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// ============= CRM TABLES =============

export const contacts = pgTable("contacts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  email: varchar("email"),
  phone: varchar("phone"),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  position: varchar("position"),
  source: varchar("source"), // linkedin, cold_outreach, inbound, outbound, network
  notes: text("notes"),
  strength: varchar("strength").default('weak'), // strong, moderate, weak
  lastContactDate: timestamp("last_contact_date"),
  contactFrequency: integer("contact_frequency").default(0), // emails in last 90 days
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const companies = pgTable("companies", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  website: varchar("website"),
  industry: varchar("industry"),
  size: varchar("size"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const deals = pgTable("deals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar("title").notNull(),
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  value: integer("value"), // in cents
  source: varchar("source"), // cold_email, inbound, previous_client, referral, network
  status: varchar("status").notNull().default('open'), // open, won, lost
  stage: varchar("stage").notNull().default('lead'), // lead, qualified, proposal, negotiation, closed
  probability: integer("probability").default(50), // 0-100
  expectedCloseDate: date("expected_close_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============= PROJECT MANAGEMENT TABLES =============

export const projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  type: varchar("type").notNull(), // client, quarterly
  clientName: varchar("client_name"), // for client projects
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  service: varchar("service"), // for client projects
  paymentModel: varchar("payment_model"), // retainer, one_off
  startDate: date("start_date"),
  endDate: date("end_date"),
  hoursPerWeek: integer("hours_per_week"),
  status: varchar("status").notNull().default('active'), // active, completed, on_hold
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar("title").notNull(),
  description: text("description"),
  status: varchar("status").notNull().default('todo'), // todo, in_progress, done
  priority: varchar("priority").default('medium'), // low, medium, high
  dueDate: timestamp("due_date"),
  assignedUserId: varchar("assigned_user_id").references(() => users.id, { onDelete: 'set null' }),
  // Cross-linking fields
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  dealId: varchar("deal_id").references(() => deals.id, { onDelete: 'set null' }),
  projectId: varchar("project_id").references(() => projects.id, { onDelete: 'set null' }),
  position: integer("position").default(0), // for ordering in kanban
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const taskComments = pgTable("task_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============= CALENDAR & EMAIL TABLES =============

export const calendarEvents = pgTable("calendar_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar("title").notNull(),
  description: text("description"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  googleEventId: varchar("google_event_id"), // for synced events
  // Cross-linking
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'set null' }),
  dealId: varchar("deal_id").references(() => deals.id, { onDelete: 'set null' }),
  projectId: varchar("project_id").references(() => projects.id, { onDelete: 'set null' }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const emailInteractions = pgTable("email_interactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  contactId: varchar("contact_id").references(() => contacts.id, { onDelete: 'cascade' }),
  gmailMessageId: varchar("gmail_message_id"),
  subject: varchar("subject"),
  snippet: text("snippet"),
  isOutgoing: boolean("is_outgoing").default(false),
  sentAt: timestamp("sent_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Unified inbox - stores emails from Gmail and Outlook
export const emails = pgTable("emails", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  messageId: varchar("message_id").notNull(), // Gmail/Outlook message ID
  threadId: varchar("thread_id"),
  source: varchar("source").notNull(), // gmail, outlook
  senderName: varchar("sender_name"),
  senderEmail: varchar("sender_email").notNull(),
  subject: varchar("subject"),
  preview: text("preview"), // snippet/preview text
  bodyText: text("body_text"), // plain text body
  bodyHtml: text("body_html"), // html body
  receivedAt: timestamp("received_at").notNull(),
  isRead: boolean("is_read").default(false),
  isImportant: boolean("is_important").default(false),
  isArchived: boolean("is_archived").default(false),
  labels: text("labels").array(), // Gmail labels
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============= AUTOMATION TABLES =============

export const automations = pgTable("automations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  isActive: boolean("is_active").default(true),
  triggerType: varchar("trigger_type").notNull(), // deal_added, deal_stale, contact_added
  triggerConditions: jsonb("trigger_conditions"), // e.g., { daysWithoutClose: 20 }
  actionType: varchar("action_type").notNull(), // send_email, create_task
  actionData: jsonb("action_data"), // e.g., { emailTemplate: "..." }
  lastRunAt: timestamp("last_run_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const automationLogs = pgTable("automation_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  automationId: varchar("automation_id").notNull().references(() => automations.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  status: varchar("status").notNull(), // success, error
  triggerData: jsonb("trigger_data"), // what triggered it
  actionResult: jsonb("action_result"), // what happened
  errorMessage: text("error_message"),
  executedAt: timestamp("executed_at").defaultNow().notNull(),
});

// ============= ACCOUNTING TABLES =============

export const invoices = pgTable("invoices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  projectId: varchar("project_id").references(() => projects.id, { onDelete: 'set null' }),
  companyId: varchar("company_id").references(() => companies.id, { onDelete: 'set null' }),
  moneybirdId: varchar("moneybird_id"), // External Moneybird invoice ID
  invoiceNumber: varchar("invoice_number"),
  status: varchar("status").default("draft"), // draft, sent, paid, overdue
  amount: integer("amount").notNull(), // in cents
  currency: varchar("currency").default("EUR"),
  invoiceDate: timestamp("invoice_date").notNull(),
  dueDate: timestamp("due_date"),
  description: text("description"),
  lineItems: jsonb("line_items"), // Array of {description, quantity, price, taxRate}
  syncedAt: timestamp("synced_at"), // Last sync with Moneybird
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============= TIME TRACKING TABLES =============

export const projectTimeEntries = pgTable("project_time_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull().references(() => projects.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  weekStartDate: date("week_start_date").notNull(), // Monday of the week
  hoursWorked: integer("hours_worked").notNull().default(0), // hours worked that week
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============= RELATIONS =============

export const usersRelations = relations(users, ({ many }) => ({
  contacts: many(contacts),
  companies: many(companies),
  deals: many(deals),
  projects: many(projects),
  tasks: many(tasks),
  calendarEvents: many(calendarEvents),
  emails: many(emails),
  automations: many(automations),
  projectTimeEntries: many(projectTimeEntries),
}));

export const contactsRelations = relations(contacts, ({ one, many }) => ({
  user: one(users, { fields: [contacts.userId], references: [users.id] }),
  company: one(companies, { fields: [contacts.companyId], references: [companies.id] }),
  deals: many(deals),
  tasks: many(tasks),
  calendarEvents: many(calendarEvents),
  emailInteractions: many(emailInteractions),
}));

export const companiesRelations = relations(companies, ({ one, many }) => ({
  user: one(users, { fields: [companies.userId], references: [users.id] }),
  contacts: many(contacts),
  deals: many(deals),
  projects: many(projects),
}));

export const dealsRelations = relations(deals, ({ one, many }) => ({
  user: one(users, { fields: [deals.userId], references: [users.id] }),
  contact: one(contacts, { fields: [deals.contactId], references: [contacts.id] }),
  company: one(companies, { fields: [deals.companyId], references: [companies.id] }),
  tasks: many(tasks),
  calendarEvents: many(calendarEvents),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  user: one(users, { fields: [projects.userId], references: [users.id] }),
  company: one(companies, { fields: [projects.companyId], references: [companies.id] }),
  tasks: many(tasks),
  calendarEvents: many(calendarEvents),
  timeEntries: many(projectTimeEntries),
}));

export const projectTimeEntriesRelations = relations(projectTimeEntries, ({ one }) => ({
  project: one(projects, { fields: [projectTimeEntries.projectId], references: [projects.id] }),
  user: one(users, { fields: [projectTimeEntries.userId], references: [users.id] }),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  user: one(users, { fields: [tasks.userId], references: [users.id] }),
  assignedUser: one(users, { fields: [tasks.assignedUserId], references: [users.id] }),
  contact: one(contacts, { fields: [tasks.contactId], references: [contacts.id] }),
  deal: one(deals, { fields: [tasks.dealId], references: [deals.id] }),
  project: one(projects, { fields: [tasks.projectId], references: [projects.id] }),
  comments: many(taskComments),
}));

export const taskCommentsRelations = relations(taskComments, ({ one }) => ({
  task: one(tasks, { fields: [taskComments.taskId], references: [tasks.id] }),
  user: one(users, { fields: [taskComments.userId], references: [users.id] }),
}));

export const calendarEventsRelations = relations(calendarEvents, ({ one }) => ({
  user: one(users, { fields: [calendarEvents.userId], references: [users.id] }),
  contact: one(contacts, { fields: [calendarEvents.contactId], references: [contacts.id] }),
  deal: one(deals, { fields: [calendarEvents.dealId], references: [deals.id] }),
  project: one(projects, { fields: [calendarEvents.projectId], references: [projects.id] }),
}));

export const emailInteractionsRelations = relations(emailInteractions, ({ one }) => ({
  user: one(users, { fields: [emailInteractions.userId], references: [users.id] }),
  contact: one(contacts, { fields: [emailInteractions.contactId], references: [contacts.id] }),
}));

export const emailsRelations = relations(emails, ({ one }) => ({
  user: one(users, { fields: [emails.userId], references: [users.id] }),
}));

export const automationsRelations = relations(automations, ({ one }) => ({
  user: one(users, { fields: [automations.userId], references: [users.id] }),
}));

// ============= INSERT SCHEMAS =============

export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
  strength: true,
  lastContactDate: true,
  contactFrequency: true,
});

export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDealSchema = createInsertSchema(deals).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  value: z.coerce.number().optional(),
  probability: z.coerce.number().optional(),
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskCommentSchema = createInsertSchema(taskComments).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCalendarEventSchema = createInsertSchema(calendarEvents).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAutomationSchema = createInsertSchema(automations).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
  lastRunAt: true,
});

// ============= TYPES =============

export type Contact = typeof contacts.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;

export type Company = typeof companies.$inferSelect;
export type InsertCompany = z.infer<typeof insertCompanySchema>;

export type Deal = typeof deals.$inferSelect;
export type InsertDeal = z.infer<typeof insertDealSchema>;

export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export type TaskComment = typeof taskComments.$inferSelect;
export type InsertTaskComment = z.infer<typeof insertTaskCommentSchema>;

export type CalendarEvent = typeof calendarEvents.$inferSelect;
export type InsertCalendarEvent = z.infer<typeof insertCalendarEventSchema>;

export type EmailInteraction = typeof emailInteractions.$inferSelect;

export const insertEmailSchema = createInsertSchema(emails).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export type Email = typeof emails.$inferSelect;
export type InsertEmail = z.infer<typeof insertEmailSchema>;

export type Automation = typeof automations.$inferSelect;
export type InsertAutomation = z.infer<typeof insertAutomationSchema>;

export type AutomationLog = typeof automationLogs.$inferSelect;

export const insertInvoiceSchema = createInsertSchema(invoices).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
  syncedAt: true,
});

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;

export const insertProjectTimeEntrySchema = createInsertSchema(projectTimeEntries).omit({
  id: true,
  userId: true,
  createdAt: true,
  updatedAt: true,
});

export type ProjectTimeEntry = typeof projectTimeEntries.$inferSelect;
export type InsertProjectTimeEntry = z.infer<typeof insertProjectTimeEntrySchema>;
