// Moneybird API Client
// Docs: https://developer.moneybird.com/

interface MoneybirdConfig {
  apiToken: string;
  administrationId: string;
}

interface MoneybirdInvoice {
  contact_id: string;
  reference?: string;
  invoice_date?: string;
  due_date?: string;
  currency?: string;
  details_attributes: Array<{
    description: string;
    price: string;
    amount: string | number;
    tax_rate_id?: string;
    ledger_account_id?: string;
  }>;
}

export class MoneybirdClient {
  private baseUrl: string;
  private token: string;

  constructor(config: MoneybirdConfig) {
    this.baseUrl = `https://moneybird.com/api/v2/${config.administrationId}`;
    this.token = config.apiToken;
  }

  private async request(method: string, endpoint: string, data?: any) {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json',
    };

    const options: RequestInit = {
      method,
      headers,
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);
    
    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Moneybird API error: ${response.status} - ${error}`);
    }

    return response.json();
  }

  async createInvoice(invoice: MoneybirdInvoice) {
    return this.request('POST', '/sales_invoices.json', {
      sales_invoice: invoice,
    });
  }

  async getInvoice(invoiceId: string) {
    return this.request('GET', `/sales_invoices/${invoiceId}.json`);
  }

  async listInvoices(params?: { page?: number; per_page?: number }) {
    const query = new URLSearchParams(params as any).toString();
    return this.request('GET', `/sales_invoices.json${query ? '?' + query : ''}`);
  }

  async sendInvoice(invoiceId: string, emailAddress: string, emailMessage?: string) {
    return this.request('PATCH', `/sales_invoices/${invoiceId}/send_invoice.json`, {
      sales_invoice_sending: {
        delivery_method: 'Email',
        email_address: emailAddress,
        email_message: emailMessage || 'Please find your invoice attached.',
      },
    });
  }

  async getContacts() {
    return this.request('GET', '/contacts.json');
  }

  async createContact(contact: { company_name?: string; firstname?: string; lastname?: string; email?: string }) {
    return this.request('POST', '/contacts.json', { contact });
  }
}

// Helper to get Moneybird client for a user
// In a real app, you'd store API tokens per user in the database
export async function getMoneybirdClient(userId: string): Promise<MoneybirdClient | null> {
  // For now, check if env vars are set (simple implementation)
  const apiToken = process.env.MONEYBIRD_API_TOKEN;
  const adminId = process.env.MONEYBIRD_ADMINISTRATION_ID;

  if (!apiToken || !adminId) {
    return null;
  }

  return new MoneybirdClient({
    apiToken,
    administrationId: adminId,
  });
}
