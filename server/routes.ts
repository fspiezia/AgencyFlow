import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { getUncachableGmailClient } from "./gmail";
import { getUncachableGoogleCalendarClient } from "./calendar";
import { getMoneybirdClient } from "./moneybird";
import {
  insertContactSchema,
  insertCompanySchema,
  insertDealSchema,
  insertProjectSchema,
  insertTaskSchema,
  insertTaskCommentSchema,
  insertCalendarEventSchema,
  insertAutomationSchema,
  insertInvoiceSchema,
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Contact routes
  app.get("/api/contacts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const contacts = await storage.getContacts(userId);
      res.json(contacts);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/contacts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validated = insertContactSchema.parse(req.body);
      const contact = await storage.createContact({ ...validated, userId });
      res.json(contact);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/contacts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const existing = await storage.getContact(id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Contact not found" });
      }
      const contact = await storage.updateContact(id, req.body);
      res.json(contact);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/contacts/import", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { data } = req.body;
      
      if (!Array.isArray(data) || data.length === 0) {
        return res.status(400).json({ message: "No data provided" });
      }

      const results = [];
      const errors = [];

      for (const row of data) {
        try {
          const contactData = {
            name: row.name || '',
            email: row.email || null,
            phone: row.phone || null,
            company: row.company || null,
            source: row.source || null
          };
          const validated = insertContactSchema.parse(contactData);
          const contact = await storage.createContact({ ...validated, userId });
          results.push(contact);
        } catch (error: any) {
          errors.push({ row, error: error.message });
        }
      }

      res.json({ 
        success: results.length, 
        failed: errors.length, 
        results, 
        errors 
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Company routes
  app.get("/api/companies", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const companies = await storage.getCompanies(userId);
      res.json(companies);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/companies", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validated = insertCompanySchema.parse(req.body);
      const company = await storage.createCompany({ ...validated, userId });
      res.json(company);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/companies/import", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { data } = req.body;
      
      if (!Array.isArray(data) || data.length === 0) {
        return res.status(400).json({ message: "No data provided" });
      }

      const results = [];
      const errors = [];

      for (const row of data) {
        try {
          const companyData = {
            name: row.name || '',
            website: row.website || null,
            industry: row.industry || null,
            size: row.size || null
          };
          const validated = insertCompanySchema.parse(companyData);
          const company = await storage.createCompany({ ...validated, userId });
          results.push(company);
        } catch (error: any) {
          errors.push({ row, error: error.message });
        }
      }

      res.json({ 
        success: results.length, 
        failed: errors.length, 
        results, 
        errors 
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Deal routes
  app.get("/api/deals", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const deals = await storage.getDeals(userId);
      res.json(deals);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/deals", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validated = insertDealSchema.parse(req.body);
      const deal = await storage.createDeal({ ...validated, userId });
      res.json(deal);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/deals/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const existing = await storage.getDeal(id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Deal not found" });
      }
      const deal = await storage.updateDeal(id, req.body);
      res.json(deal);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/deals/:id/stage", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { stage } = req.body;
      const userId = req.user.claims.sub;
      const existing = await storage.getDeal(id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Deal not found" });
      }
      const deal = await storage.updateDeal(id, { stage });
      res.json(deal);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/deals/:id/status", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const userId = req.user.claims.sub;
      const existing = await storage.getDeal(id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Deal not found" });
      }
      const deal = await storage.updateDeal(id, { status });
      res.json(deal);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/deals/import", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { data } = req.body;
      
      if (!Array.isArray(data) || data.length === 0) {
        return res.status(400).json({ message: "No data provided" });
      }

      const results = [];
      const errors = [];

      for (const row of data) {
        try {
          const dealData = {
            title: row.title || '',
            value: row.value ? Number(row.value) : null,
            stage: row.stage || 'lead',
            source: row.source || null,
            contactName: row.contactName || null,
            contactId: row.contactId || null,
            companyId: row.companyId || null,
            status: 'open'
          };
          const validated = insertDealSchema.parse(dealData);
          const deal = await storage.createDeal({ ...validated, userId });
          results.push(deal);
        } catch (error: any) {
          errors.push({ row, error: error.message });
        }
      }

      res.json({ 
        success: results.length, 
        failed: errors.length, 
        results, 
        errors 
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Project routes
  app.get("/api/projects", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const projects = await storage.getProjects(userId);
      res.json(projects);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/projects", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validated = insertProjectSchema.parse(req.body);
      const project = await storage.createProject({ ...validated, userId });
      res.json(project);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Task routes
  app.get("/api/tasks", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const tasks = await storage.getTasks(userId);
      res.json(tasks);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/tasks", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validated = insertTaskSchema.parse(req.body);
      const task = await storage.createTask({ ...validated, userId });
      res.json(task);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/tasks/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const existing = await storage.getTask(id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Task not found" });
      }
      const task = await storage.updateTask(id, req.body);
      res.json(task);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Task comment routes
  app.get("/api/tasks/:id/comments", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const task = await storage.getTask(id);
      if (!task || task.userId !== userId) {
        return res.status(404).json({ message: "Task not found" });
      }
      const comments = await storage.getTaskComments(id);
      res.json(comments);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/tasks/:id/comments", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const task = await storage.getTask(id);
      if (!task || task.userId !== userId) {
        return res.status(404).json({ message: "Task not found" });
      }
      const validated = insertTaskCommentSchema.parse(req.body);
      const comment = await storage.createTaskComment({ ...validated, userId });
      res.json(comment);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Calendar routes
  app.get("/api/calendar/events", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const events = await storage.getCalendarEvents(userId);
      res.json(events);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/calendar/events", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validated = insertCalendarEventSchema.parse(req.body);
      const event = await storage.createCalendarEvent({ ...validated, userId });
      res.json(event);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/calendar/sync", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const calendar = await getUncachableGoogleCalendarClient();
      
      const response = await calendar.events.list({
        calendarId: 'primary',
        timeMin: new Date().toISOString(),
        maxResults: 50,
        singleEvents: true,
        orderBy: 'startTime',
      });

      const events = response.data.items || [];
      
      for (const event of events) {
        if (event.id && event.summary && event.start?.dateTime && event.end?.dateTime) {
          await storage.createCalendarEvent({
            userId,
            title: event.summary,
            description: event.description || null,
            startTime: new Date(event.start.dateTime).toISOString(),
            endTime: new Date(event.end.dateTime).toISOString(),
            googleEventId: event.id,
          });
        }
      }

      res.json({ synced: events.length });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Email routes
  app.get("/api/emails", isAuthenticated, async (req: any, res) => {
    try {
      const gmail = await getUncachableGmailClient();
      const response = await gmail.users.messages.list({
        userId: 'me',
        maxResults: 20,
      });

      const messages = response.data.messages || [];
      const detailedMessages = [];

      for (const msg of messages.slice(0, 5)) {
        if (msg.id) {
          const detail = await gmail.users.messages.get({
            userId: 'me',
            id: msg.id,
          });
          detailedMessages.push(detail.data);
        }
      }

      res.json(detailedMessages);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/emails/send", isAuthenticated, async (req: any, res) => {
    try {
      const { to, subject, body } = req.body;
      const gmail = await getUncachableGmailClient();
      
      const message = [
        `To: ${to}`,
        `Subject: ${subject}`,
        '',
        body
      ].join('\n');

      const encodedMessage = Buffer.from(message)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      await gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedMessage,
        },
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/emails/analyze", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { contactId } = req.body;
      
      const contact = await storage.getContact(contactId);
      if (!contact) {
        return res.status(404).json({ message: "Contact not found" });
      }
      if (contact.userId !== userId) {
        return res.status(404).json({ message: "Contact not found" });
      }
      if (!contact.email) {
        return res.status(400).json({ message: "Contact email not found" });
      }

      const gmail = await getUncachableGmailClient();
      const response = await gmail.users.messages.list({
        userId: 'me',
        q: contact.email,
        maxResults: 100,
      });

      const messages = response.data.messages || [];
      const last90Days = new Date();
      last90Days.setDate(last90Days.getDate() - 90);

      let recentCount = 0;
      let lastContactDate: Date | null = null;

      for (const msg of messages.slice(0, 20)) {
        if (msg.id) {
          const detail = await gmail.users.messages.get({
            userId: 'me',
            id: msg.id,
          });
          
          const sentDate = new Date(parseInt(detail.data.internalDate || '0'));
          if (sentDate > last90Days) {
            recentCount++;
          }
          if (!lastContactDate || sentDate > lastContactDate) {
            lastContactDate = sentDate;
          }
        }
      }

      let strength = 'weak';
      if (recentCount >= 10) strength = 'strong';
      else if (recentCount >= 5) strength = 'moderate';

      await storage.updateContact(contactId, {
        strength,
        lastContactDate: lastContactDate?.toISOString() || null,
        contactFrequency: recentCount,
      });

      res.json({ strength, lastContactDate, contactFrequency: recentCount });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Unified Inbox routes
  app.get("/api/inbox", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { source, isArchived } = req.query;
      
      const options: any = {};
      if (source) options.source = source;
      if (isArchived !== undefined) options.isArchived = isArchived === 'true';
      
      const emails = await storage.getEmails(userId, options);
      res.json(emails);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/inbox/sync", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const gmail = await getUncachableGmailClient();
      
      const response = await gmail.users.messages.list({
        userId: 'me',
        maxResults: 50,
      });

      const messages = response.data.messages || [];
      let syncedCount = 0;

      for (const msg of messages) {
        if (msg.id) {
          const existing = await storage.getEmailByMessageId(msg.id, userId);
          if (existing) continue;

          const detail = await gmail.users.messages.get({
            userId: 'me',
            id: msg.id,
            format: 'full',
          });

          const headers = detail.data.payload?.headers || [];
          const getHeader = (name: string) => headers.find(h => h.name?.toLowerCase() === name.toLowerCase())?.value || '';
          
          const from = getHeader('from');
          const fromMatch = from.match(/(?:"?([^"]*)"?\s)?(?:<?(.+@[^>]+)>?)/);
          const senderName = fromMatch?.[1]?.trim() || fromMatch?.[2]?.split('@')[0] || 'Unknown';
          const senderEmail = fromMatch?.[2] || from;

          let bodyText = '';
          let bodyHtml = '';
          
          const parts = detail.data.payload?.parts || [detail.data.payload];
          for (const part of parts) {
            if (part?.mimeType === 'text/plain' && part.body?.data) {
              bodyText = Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
            if (part?.mimeType === 'text/html' && part.body?.data) {
              bodyHtml = Buffer.from(part.body.data, 'base64').toString('utf-8');
            }
          }

          await storage.createEmail({
            userId,
            messageId: msg.id,
            threadId: detail.data.threadId || null,
            source: 'gmail',
            senderName,
            senderEmail,
            subject: getHeader('subject') || '(no subject)',
            preview: detail.data.snippet || null,
            bodyText,
            bodyHtml,
            receivedAt: new Date(parseInt(detail.data.internalDate || '0')).toISOString(),
            isRead: !(detail.data.labelIds?.includes('UNREAD')),
            isImportant: detail.data.labelIds?.includes('IMPORTANT') || false,
            isArchived: !detail.data.labelIds?.includes('INBOX'),
            labels: detail.data.labelIds || [],
          });
          
          syncedCount++;
        }
      }

      res.json({ synced: syncedCount, total: messages.length });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.get("/api/inbox/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const email = await storage.getEmail(id);
      
      if (!email || email.userId !== userId) {
        return res.status(404).json({ message: "Email not found" });
      }
      
      res.json(email);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/inbox/send", isAuthenticated, async (req: any, res) => {
    try {
      const { to, subject, body, inReplyTo } = req.body;
      const gmail = await getUncachableGmailClient();
      
      const messageParts = [
        `To: ${to}`,
        `Subject: ${subject}`,
      ];
      
      if (inReplyTo) {
        messageParts.push(`In-Reply-To: ${inReplyTo}`);
      }
      
      messageParts.push('');
      messageParts.push(body);
      
      const message = messageParts.join('\n');
      const encodedMessage = Buffer.from(message)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      await gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: encodedMessage,
        },
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/inbox/:id/read", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const { isRead } = req.body;
      
      const email = await storage.getEmail(id);
      if (!email || email.userId !== userId) {
        return res.status(404).json({ message: "Email not found" });
      }
      
      const updated = await storage.markEmailAsRead(id, isRead);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/inbox/:id/important", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const { isImportant } = req.body;
      
      const email = await storage.getEmail(id);
      if (!email || email.userId !== userId) {
        return res.status(404).json({ message: "Email not found" });
      }
      
      const updated = await storage.markEmailAsImportant(id, isImportant);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.patch("/api/inbox/:id/archive", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const { isArchived } = req.body;
      
      const email = await storage.getEmail(id);
      if (!email || email.userId !== userId) {
        return res.status(404).json({ message: "Email not found" });
      }
      
      const updated = await storage.archiveEmail(id, isArchived);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.delete("/api/inbox/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      const email = await storage.getEmail(id);
      if (!email || email.userId !== userId) {
        return res.status(404).json({ message: "Email not found" });
      }
      
      await storage.deleteEmail(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Automation routes
  app.get("/api/automations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const automations = await storage.getAutomations(userId);
      res.json(automations);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/automations", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validated = insertAutomationSchema.parse(req.body);
      const automation = await storage.createAutomation({ ...validated, userId });
      res.json(automation);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.patch("/api/automations/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const existing = await storage.getAutomation(id);
      if (!existing || existing.userId !== userId) {
        return res.status(404).json({ message: "Automation not found" });
      }
      const automation = await storage.updateAutomation(id, req.body);
      res.json(automation);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/automations/:id/logs", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const automation = await storage.getAutomation(id);
      if (!automation || automation.userId !== userId) {
        return res.status(404).json({ message: "Automation not found" });
      }
      const logs = await storage.getAutomationLogs(id);
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  // Invoice routes
  app.get("/api/invoices", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const invoices = await storage.getInvoices(userId);
      res.json(invoices);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  app.post("/api/invoices", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      // Convert date strings to Date objects
      const data = {
        ...req.body,
        invoiceDate: req.body.invoiceDate ? new Date(req.body.invoiceDate) : new Date(),
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined,
      };
      const validated = insertInvoiceSchema.parse(data);
      const invoice = await storage.createInvoice({ ...validated, userId });
      res.json(invoice);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.post("/api/invoices/:id/sync-moneybird", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      const invoice = await storage.getInvoice(id);
      
      if (!invoice || invoice.userId !== userId) {
        return res.status(404).json({ message: "Invoice not found" });
      }

      const moneybird = await getMoneybirdClient(userId);
      if (!moneybird) {
        return res.status(400).json({ message: "Moneybird not configured. Please set MONEYBIRD_API_TOKEN and MONEYBIRD_ADMINISTRATION_ID" });
      }

      // Get company info for contact
      let contactId = req.body.contactId;
      
      if (!contactId) {
        // Try to find or create contact in Moneybird
        const company = invoice.companyId ? await storage.getCompany(invoice.companyId) : null;
        
        if (company) {
          // Get a contact from this company to use email
          const contacts = await storage.getContacts(userId);
          const companyContact = contacts.find(c => c.companyId === company.id && c.email);
          
          const moneybirdContact = await moneybird.createContact({
            company_name: company.name,
            email: companyContact?.email || undefined,
          });
          contactId = moneybirdContact.id;
        }
      }

      if (!contactId) {
        return res.status(400).json({ message: "No contact ID provided and could not determine from project" });
      }

      // Create invoice in Moneybird
      const lineItems = (invoice.lineItems as any[]) || [];
      const invoiceDate = new Date(invoice.invoiceDate);
      const dueDate = invoice.dueDate ? new Date(invoice.dueDate) : undefined;
      
      const moneybirdInvoice = await moneybird.createInvoice({
        contact_id: contactId,
        reference: invoice.invoiceNumber || `INV-${invoice.id.slice(0, 8)}`,
        invoice_date: invoiceDate.toISOString().split('T')[0],
        due_date: dueDate?.toISOString().split('T')[0],
        currency: invoice.currency || 'EUR',
        details_attributes: lineItems.map(item => ({
          description: item.description,
          price: (item.price / 100).toString(),
          amount: item.quantity.toString(),
        })),
      });

      // Update local invoice with Moneybird ID
      const updated = await storage.updateInvoice(id, {
        moneybirdId: moneybirdInvoice.id,
        syncedAt: new Date(),
      });

      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
