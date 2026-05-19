export interface Email {
  id: string;
  threadId: string;
  messageId?: string;
  from: string;
  to: string;
  subject: string;
  date: string;
  snippet: string;
  read: boolean;
  body?: string;
}

export interface InboxConfig {
  address: string;       // e.g. sales@yourdomain.com
  label: string;         // e.g. "Sales"
  gmailTag: string;      // e.g. "sales" (derived from target address/routing)
  gmailLabel: string;    // e.g. "inbox/sales"
  color: string;         // Hex color code for UI tags
}
