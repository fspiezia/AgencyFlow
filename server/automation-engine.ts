import { db } from "./db";
import { automations, automationLogs, deals, contacts, tasks } from "@shared/schema";
import { eq, and, lt, sql } from "drizzle-orm";
import { getUncachableGmailClient } from "./gmail";
import type { Automation, Deal, Contact } from "@shared/schema";

export class AutomationEngine {
  async processAutomations() {
    try {
      // Get all active automations
      const activeAutomations = await db
        .select()
        .from(automations)
        .where(eq(automations.isActive, true));

      for (const automation of activeAutomations) {
        await this.processAutomation(automation);
      }
    } catch (error) {
      console.error("Error processing automations:", error);
    }
  }

  async processAutomation(automation: Automation) {
    try {
      const triggers = await this.checkTriggers(automation);
      
      for (const triggerData of triggers) {
        try {
          const actionResult = await this.executeAction(automation, triggerData);
          
          // Log success
          await db.insert(automationLogs).values({
            automationId: automation.id,
            userId: automation.userId,
            status: "success",
            triggerData: triggerData as any,
            actionResult: actionResult as any,
          });
        } catch (error: any) {
          // Log error
          await db.insert(automationLogs).values({
            automationId: automation.id,
            userId: automation.userId,
            status: "error",
            triggerData: triggerData as any,
            errorMessage: error.message,
          });
        }
      }

      // Always update last run time (even if no triggers fired)
      // This prevents re-triggering old items after idle periods
      await db
        .update(automations)
        .set({ lastRunAt: new Date() })
        .where(eq(automations.id, automation.id));
    } catch (error) {
      console.error(`Error processing automation ${automation.id}:`, error);
    }
  }

  async checkTriggers(automation: Automation): Promise<any[]> {
    const { triggerType, triggerConditions, userId, lastRunAt } = automation;

    switch (triggerType) {
      case "deal_added": {
        // Find deals created after last run (or in last 5 minutes if never run)
        const cutoffTime = lastRunAt || new Date(Date.now() - 5 * 60 * 1000);
        const newDeals = await db
          .select()
          .from(deals)
          .where(
            and(
              eq(deals.userId, userId),
              sql`${deals.createdAt} > ${cutoffTime}`
            )
          );
        return newDeals.map((deal) => ({ type: "deal", entity: deal }));
      }

      case "deal_stale": {
        // Find deals that haven't closed after X days
        const daysWithoutClose = (triggerConditions as any)?.daysWithoutClose || 20;
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysWithoutClose);

        // Get deals that became stale since last run
        const staleDeals = await db
          .select()
          .from(deals)
          .where(
            and(
              eq(deals.userId, userId),
              eq(deals.status, "open"),
              sql`${deals.createdAt} < ${cutoffDate}`
            )
          );

        // Filter out deals we've already processed in the last run
        // Only trigger on deals that JUST became stale (created before cutoff, but after last check)
        const lastCheck = lastRunAt || new Date(0); // If never run, use epoch
        const previousCutoffDate = new Date(lastCheck);
        previousCutoffDate.setDate(previousCutoffDate.getDate() - daysWithoutClose);

        const newlyStaleDeals = staleDeals.filter(deal => {
          // Deal is stale now (created before cutoffDate)
          // But was NOT stale at last check (created after previousCutoffDate)
          return new Date(deal.createdAt) > previousCutoffDate;
        });

        return newlyStaleDeals.map((deal) => ({ type: "deal", entity: deal }));
      }

      case "contact_added": {
        // Find contacts created after last run (or in last 5 minutes if never run)
        const cutoffTime = lastRunAt || new Date(Date.now() - 5 * 60 * 1000);
        const newContacts = await db
          .select()
          .from(contacts)
          .where(
            and(
              eq(contacts.userId, userId),
              sql`${contacts.createdAt} > ${cutoffTime}`
            )
          );
        return newContacts.map((contact) => ({ type: "contact", entity: contact }));
      }

      default:
        return [];
    }
  }

  async executeAction(automation: Automation, triggerData: any): Promise<any> {
    const { actionType, actionData, userId } = automation;

    switch (actionType) {
      case "send_email": {
        const emailData = actionData as any;
        const entity = triggerData.entity;
        
        // Get contact email
        let recipientEmail: string | null = null;
        let recipientName = "";

        if (triggerData.type === "contact") {
          recipientEmail = entity.email;
          recipientName = entity.name;
        } else if (triggerData.type === "deal" && entity.contactId) {
          const contact = await db
            .select()
            .from(contacts)
            .where(eq(contacts.id, entity.contactId))
            .limit(1);
          if (contact[0]) {
            recipientEmail = contact[0].email;
            recipientName = contact[0].name;
          }
        }

        if (!recipientEmail) {
          throw new Error("No recipient email found");
        }

        // Replace template variables
        let subject = emailData.subject || "Automated message";
        let body = emailData.body || "";

        // Simple template variable replacement
        subject = subject
          .replace("{{contact.name}}", recipientName)
          .replace("{{deal.title}}", entity.title || "");
        body = body
          .replace("{{contact.name}}", recipientName)
          .replace("{{deal.title}}", entity.title || "")
          .replace("{{deal.value}}", entity.value ? `$${entity.value / 100}` : "");

        // Send email via Gmail
        const gmail = await getUncachableGmailClient();
        const message = [`To: ${recipientEmail}`, `Subject: ${subject}`, "", body].join("\n");
        const encodedMessage = Buffer.from(message)
          .toString("base64")
          .replace(/\+/g, "-")
          .replace(/\//g, "_")
          .replace(/=+$/, "");

        await gmail.users.messages.send({
          userId: "me",
          requestBody: {
            raw: encodedMessage,
          },
        });

        return {
          action: "send_email",
          recipient: recipientEmail,
          subject,
        };
      }

      case "create_task": {
        const taskData = actionData as any;
        const entity = triggerData.entity;

        // Replace template variables in task title and description
        let title = taskData.title || "Follow up";
        let description = taskData.description || "";

        if (triggerData.type === "contact") {
          title = title.replace("{{contact.name}}", entity.name);
          description = description.replace("{{contact.name}}", entity.name);
        } else if (triggerData.type === "deal") {
          title = title.replace("{{deal.title}}", entity.title);
          description = description.replace("{{deal.title}}", entity.title);
        }

        // Create task
        const newTask = await db.insert(tasks).values({
          userId,
          title,
          description,
          priority: taskData.priority || "medium",
          status: "todo",
          contactId: triggerData.type === "contact" ? entity.id : entity.contactId || null,
          dealId: triggerData.type === "deal" ? entity.id : null,
        }).returning();

        return {
          action: "create_task",
          taskId: newTask[0].id,
          title,
        };
      }

      default:
        throw new Error(`Unknown action type: ${actionType}`);
    }
  }
}

// Create singleton instance
export const automationEngine = new AutomationEngine();

// Auto-run every 2 minutes
setInterval(() => {
  automationEngine.processAutomations().catch(console.error);
}, 2 * 60 * 1000);

// Run on startup (after a small delay to let server initialize)
setTimeout(() => {
  automationEngine.processAutomations().catch(console.error);
}, 10000);
