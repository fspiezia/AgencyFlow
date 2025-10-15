import {
  users,
  contacts,
  companies,
  deals,
  projects,
  tasks,
  taskComments,
  calendarEvents,
  emailInteractions,
  emails,
  automations,
  automationLogs,
  invoices,
  projectTimeEntries,
  type User,
  type UpsertUser,
  type Contact,
  type InsertContact,
  type Company,
  type InsertCompany,
  type Deal,
  type InsertDeal,
  type Project,
  type InsertProject,
  type Task,
  type InsertTask,
  type TaskComment,
  type InsertTaskComment,
  type CalendarEvent,
  type InsertCalendarEvent,
  type EmailInteraction,
  type Email,
  type InsertEmail,
  type Automation,
  type InsertAutomation,
  type AutomationLog,
  type Invoice,
  type InsertInvoice,
  type ProjectTimeEntry,
  type InsertProjectTimeEntry,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // User operations (Required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Contact operations
  getContacts(userId: string): Promise<Contact[]>;
  getContact(id: string): Promise<Contact | undefined>;
  createContact(contact: InsertContact): Promise<Contact>;
  updateContact(id: string, data: Partial<InsertContact>): Promise<Contact>;
  deleteContact(id: string): Promise<void>;
  
  // Company operations
  getCompanies(userId: string): Promise<Company[]>;
  getCompany(id: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: string, data: Partial<InsertCompany>): Promise<Company>;
  deleteCompany(id: string): Promise<void>;
  
  // Deal operations
  getDeals(userId: string): Promise<Deal[]>;
  getDeal(id: string): Promise<Deal | undefined>;
  createDeal(deal: InsertDeal): Promise<Deal>;
  updateDeal(id: string, data: Partial<InsertDeal>): Promise<Deal>;
  deleteDeal(id: string): Promise<void>;
  
  // Project operations
  getProjects(userId: string): Promise<Project[]>;
  getProject(id: string): Promise<Project | undefined>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: string, data: Partial<InsertProject>): Promise<Project>;
  deleteProject(id: string): Promise<void>;
  
  // Task operations
  getTasks(userId: string): Promise<Task[]>;
  getTask(id: string): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, data: Partial<InsertTask>): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  
  // Task comment operations
  getTaskComments(taskId: string): Promise<TaskComment[]>;
  createTaskComment(comment: InsertTaskComment): Promise<TaskComment>;
  
  // Calendar operations
  getCalendarEvents(userId: string): Promise<CalendarEvent[]>;
  getCalendarEvent(id: string): Promise<CalendarEvent | undefined>;
  createCalendarEvent(event: InsertCalendarEvent): Promise<CalendarEvent>;
  updateCalendarEvent(id: string, data: Partial<InsertCalendarEvent>): Promise<CalendarEvent>;
  deleteCalendarEvent(id: string): Promise<void>;
  
  // Email interaction operations
  getEmailInteractions(userId: string, contactId?: string): Promise<EmailInteraction[]>;
  createEmailInteraction(interaction: Partial<EmailInteraction>): Promise<EmailInteraction>;
  
  // Email operations (unified inbox)
  getEmails(userId: string, options?: { source?: string; isArchived?: boolean }): Promise<Email[]>;
  getEmail(id: string): Promise<Email | undefined>;
  getEmailByMessageId(messageId: string, userId: string): Promise<Email | undefined>;
  createEmail(email: InsertEmail): Promise<Email>;
  updateEmail(id: string, data: Partial<InsertEmail>): Promise<Email>;
  deleteEmail(id: string): Promise<void>;
  markEmailAsRead(id: string, isRead: boolean): Promise<Email>;
  markEmailAsImportant(id: string, isImportant: boolean): Promise<Email>;
  archiveEmail(id: string, isArchived: boolean): Promise<Email>;
  
  // Automation operations
  getAutomations(userId: string): Promise<Automation[]>;
  getAutomation(id: string): Promise<Automation | undefined>;
  createAutomation(automation: InsertAutomation): Promise<Automation>;
  updateAutomation(id: string, data: Partial<InsertAutomation>): Promise<Automation>;
  deleteAutomation(id: string): Promise<void>;
  getAutomationLogs(automationId: string): Promise<AutomationLog[]>;

  // Invoice operations
  getInvoices(userId: string): Promise<Invoice[]>;
  getInvoice(id: string): Promise<Invoice | undefined>;
  createInvoice(invoice: InsertInvoice): Promise<Invoice>;
  updateInvoice(id: string, data: Partial<InsertInvoice>): Promise<Invoice>;
  deleteInvoice(id: string): Promise<void>;

  // Time tracking operations
  getProjectTimeEntries(projectId: string): Promise<ProjectTimeEntry[]>;
  getProjectTimeEntry(id: string): Promise<ProjectTimeEntry | undefined>;
  createProjectTimeEntry(entry: InsertProjectTimeEntry): Promise<ProjectTimeEntry>;
  updateProjectTimeEntry(id: string, data: Partial<InsertProjectTimeEntry>): Promise<ProjectTimeEntry>;
  deleteProjectTimeEntry(id: string): Promise<void>;
  getCurrentWeekHours(projectId: string, weekStartDate: string): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Contact operations
  async getContacts(userId: string): Promise<Contact[]> {
    return await db.select().from(contacts).where(eq(contacts.userId, userId)).orderBy(desc(contacts.createdAt));
  }

  async getContact(id: string): Promise<Contact | undefined> {
    const [contact] = await db.select().from(contacts).where(eq(contacts.id, id));
    return contact;
  }

  async createContact(contact: InsertContact): Promise<Contact> {
    const [newContact] = await db.insert(contacts).values(contact).returning();
    return newContact;
  }

  async updateContact(id: string, data: Partial<InsertContact>): Promise<Contact> {
    const [updated] = await db.update(contacts).set({ ...data, updatedAt: new Date() }).where(eq(contacts.id, id)).returning();
    return updated;
  }

  async deleteContact(id: string): Promise<void> {
    await db.delete(contacts).where(eq(contacts.id, id));
  }

  // Company operations
  async getCompanies(userId: string): Promise<Company[]> {
    return await db.select().from(companies).where(eq(companies.userId, userId)).orderBy(desc(companies.createdAt));
  }

  async getCompany(id: string): Promise<Company | undefined> {
    const [company] = await db.select().from(companies).where(eq(companies.id, id));
    return company;
  }

  async createCompany(company: InsertCompany): Promise<Company> {
    const [newCompany] = await db.insert(companies).values(company).returning();
    return newCompany;
  }

  async updateCompany(id: string, data: Partial<InsertCompany>): Promise<Company> {
    const [updated] = await db.update(companies).set({ ...data, updatedAt: new Date() }).where(eq(companies.id, id)).returning();
    return updated;
  }

  async deleteCompany(id: string): Promise<void> {
    await db.delete(companies).where(eq(companies.id, id));
  }

  // Deal operations
  async getDeals(userId: string): Promise<Deal[]> {
    return await db.select().from(deals).where(eq(deals.userId, userId)).orderBy(desc(deals.createdAt));
  }

  async getDeal(id: string): Promise<Deal | undefined> {
    const [deal] = await db.select().from(deals).where(eq(deals.id, id));
    return deal;
  }

  async createDeal(deal: InsertDeal): Promise<Deal> {
    const [newDeal] = await db.insert(deals).values(deal).returning();
    return newDeal;
  }

  async updateDeal(id: string, data: Partial<InsertDeal>): Promise<Deal> {
    const [updated] = await db.update(deals).set({ ...data, updatedAt: new Date() }).where(eq(deals.id, id)).returning();
    return updated;
  }

  async deleteDeal(id: string): Promise<void> {
    await db.delete(deals).where(eq(deals.id, id));
  }

  // Project operations
  async getProjects(userId: string): Promise<Project[]> {
    return await db.select().from(projects).where(eq(projects.userId, userId)).orderBy(desc(projects.createdAt));
  }

  async getProject(id: string): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project;
  }

  async createProject(project: InsertProject): Promise<Project> {
    const [newProject] = await db.insert(projects).values(project).returning();
    return newProject;
  }

  async updateProject(id: string, data: Partial<InsertProject>): Promise<Project> {
    const [updated] = await db.update(projects).set({ ...data, updatedAt: new Date() }).where(eq(projects.id, id)).returning();
    return updated;
  }

  async deleteProject(id: string): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  // Task operations
  async getTasks(userId: string): Promise<Task[]> {
    return await db.select().from(tasks).where(eq(tasks.userId, userId)).orderBy(desc(tasks.createdAt));
  }

  async getTask(id: string): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task;
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [newTask] = await db.insert(tasks).values(task).returning();
    return newTask;
  }

  async updateTask(id: string, data: Partial<InsertTask>): Promise<Task> {
    const [updated] = await db.update(tasks).set({ ...data, updatedAt: new Date() }).where(eq(tasks.id, id)).returning();
    return updated;
  }

  async deleteTask(id: string): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  // Task comment operations
  async getTaskComments(taskId: string): Promise<TaskComment[]> {
    return await db.select().from(taskComments).where(eq(taskComments.taskId, taskId)).orderBy(desc(taskComments.createdAt));
  }

  async createTaskComment(comment: InsertTaskComment): Promise<TaskComment> {
    const [newComment] = await db.insert(taskComments).values(comment).returning();
    return newComment;
  }

  // Calendar operations
  async getCalendarEvents(userId: string): Promise<CalendarEvent[]> {
    return await db.select().from(calendarEvents).where(eq(calendarEvents.userId, userId)).orderBy(desc(calendarEvents.startTime));
  }

  async getCalendarEvent(id: string): Promise<CalendarEvent | undefined> {
    const [event] = await db.select().from(calendarEvents).where(eq(calendarEvents.id, id));
    return event;
  }

  async createCalendarEvent(event: InsertCalendarEvent): Promise<CalendarEvent> {
    const [newEvent] = await db.insert(calendarEvents).values(event).returning();
    return newEvent;
  }

  async updateCalendarEvent(id: string, data: Partial<InsertCalendarEvent>): Promise<CalendarEvent> {
    const [updated] = await db.update(calendarEvents).set({ ...data, updatedAt: new Date() }).where(eq(calendarEvents.id, id)).returning();
    return updated;
  }

  async deleteCalendarEvent(id: string): Promise<void> {
    await db.delete(calendarEvents).where(eq(calendarEvents.id, id));
  }

  // Email interaction operations
  async getEmailInteractions(userId: string, contactId?: string): Promise<EmailInteraction[]> {
    if (contactId) {
      return await db.select().from(emailInteractions)
        .where(and(eq(emailInteractions.userId, userId), eq(emailInteractions.contactId, contactId)))
        .orderBy(desc(emailInteractions.sentAt));
    }
    return await db.select().from(emailInteractions).where(eq(emailInteractions.userId, userId)).orderBy(desc(emailInteractions.sentAt));
  }

  async createEmailInteraction(interaction: Partial<EmailInteraction>): Promise<EmailInteraction> {
    const [newInteraction] = await db.insert(emailInteractions).values(interaction as any).returning();
    return newInteraction;
  }

  // Email operations (unified inbox)
  async getEmails(userId: string, options?: { source?: string; isArchived?: boolean }): Promise<Email[]> {
    const conditions = [eq(emails.userId, userId)];
    
    if (options?.source) {
      conditions.push(eq(emails.source, options.source));
    }
    
    if (options?.isArchived !== undefined) {
      conditions.push(eq(emails.isArchived, options.isArchived));
    }
    
    return await db.select().from(emails)
      .where(and(...conditions))
      .orderBy(desc(emails.receivedAt));
  }

  async getEmail(id: string): Promise<Email | undefined> {
    const [email] = await db.select().from(emails).where(eq(emails.id, id));
    return email;
  }

  async getEmailByMessageId(messageId: string, userId: string): Promise<Email | undefined> {
    const [email] = await db.select().from(emails)
      .where(and(eq(emails.messageId, messageId), eq(emails.userId, userId)));
    return email;
  }

  async createEmail(email: InsertEmail): Promise<Email> {
    const [newEmail] = await db.insert(emails).values(email).returning();
    return newEmail;
  }

  async updateEmail(id: string, data: Partial<InsertEmail>): Promise<Email> {
    const [updated] = await db.update(emails)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(emails.id, id))
      .returning();
    return updated;
  }

  async deleteEmail(id: string): Promise<void> {
    await db.delete(emails).where(eq(emails.id, id));
  }

  async markEmailAsRead(id: string, isRead: boolean): Promise<Email> {
    const [updated] = await db.update(emails)
      .set({ isRead, updatedAt: new Date() })
      .where(eq(emails.id, id))
      .returning();
    return updated;
  }

  async markEmailAsImportant(id: string, isImportant: boolean): Promise<Email> {
    const [updated] = await db.update(emails)
      .set({ isImportant, updatedAt: new Date() })
      .where(eq(emails.id, id))
      .returning();
    return updated;
  }

  async archiveEmail(id: string, isArchived: boolean): Promise<Email> {
    const [updated] = await db.update(emails)
      .set({ isArchived, updatedAt: new Date() })
      .where(eq(emails.id, id))
      .returning();
    return updated;
  }

  // Automation operations
  async getAutomations(userId: string): Promise<Automation[]> {
    return await db.select().from(automations).where(eq(automations.userId, userId)).orderBy(desc(automations.createdAt));
  }

  async getAutomation(id: string): Promise<Automation | undefined> {
    const [automation] = await db.select().from(automations).where(eq(automations.id, id));
    return automation;
  }

  async createAutomation(automation: InsertAutomation): Promise<Automation> {
    const [newAutomation] = await db.insert(automations).values(automation).returning();
    return newAutomation;
  }

  async updateAutomation(id: string, data: Partial<InsertAutomation>): Promise<Automation> {
    const [updated] = await db.update(automations).set({ ...data, updatedAt: new Date() }).where(eq(automations.id, id)).returning();
    return updated;
  }

  async deleteAutomation(id: string): Promise<void> {
    await db.delete(automations).where(eq(automations.id, id));
  }

  async getAutomationLogs(automationId: string): Promise<AutomationLog[]> {
    return await db.select().from(automationLogs)
      .where(eq(automationLogs.automationId, automationId))
      .orderBy(desc(automationLogs.executedAt))
      .limit(50);
  }

  // Invoice operations
  async getInvoices(userId: string): Promise<Invoice[]> {
    return await db.select().from(invoices)
      .where(eq(invoices.userId, userId))
      .orderBy(desc(invoices.createdAt));
  }

  async getInvoice(id: string): Promise<Invoice | undefined> {
    const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id));
    return invoice;
  }

  async createInvoice(invoice: InsertInvoice): Promise<Invoice> {
    const [newInvoice] = await db.insert(invoices).values(invoice).returning();
    return newInvoice;
  }

  async updateInvoice(id: string, data: Partial<InsertInvoice>): Promise<Invoice> {
    const [updated] = await db.update(invoices).set({ ...data, updatedAt: new Date() }).where(eq(invoices.id, id)).returning();
    return updated;
  }

  async deleteInvoice(id: string): Promise<void> {
    await db.delete(invoices).where(eq(invoices.id, id));
  }

  // Time tracking operations
  async getProjectTimeEntries(projectId: string): Promise<ProjectTimeEntry[]> {
    return await db.select().from(projectTimeEntries)
      .where(eq(projectTimeEntries.projectId, projectId))
      .orderBy(desc(projectTimeEntries.weekStartDate));
  }

  async getProjectTimeEntry(id: string): Promise<ProjectTimeEntry | undefined> {
    const [entry] = await db.select().from(projectTimeEntries).where(eq(projectTimeEntries.id, id));
    return entry;
  }

  async createProjectTimeEntry(entry: InsertProjectTimeEntry): Promise<ProjectTimeEntry> {
    const [newEntry] = await db.insert(projectTimeEntries).values(entry).returning();
    return newEntry;
  }

  async updateProjectTimeEntry(id: string, data: Partial<InsertProjectTimeEntry>): Promise<ProjectTimeEntry> {
    const [updated] = await db.update(projectTimeEntries).set({ ...data, updatedAt: new Date() }).where(eq(projectTimeEntries.id, id)).returning();
    return updated;
  }

  async deleteProjectTimeEntry(id: string): Promise<void> {
    await db.delete(projectTimeEntries).where(eq(projectTimeEntries.id, id));
  }

  async getCurrentWeekHours(projectId: string, weekStartDate: string): Promise<number> {
    const [entry] = await db.select().from(projectTimeEntries)
      .where(and(
        eq(projectTimeEntries.projectId, projectId),
        eq(projectTimeEntries.weekStartDate, weekStartDate)
      ));
    return entry?.hoursWorked || 0;
  }
}

export const storage = new DatabaseStorage();
