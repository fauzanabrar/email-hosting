import { google } from "googleapis";
import { auth } from "@/auth";

export async function getGmailClient() {
  const session = await auth();
  if (!session) {
    throw new Error("Unauthorized: No session found");
  }
  
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  
  oauth2Client.setCredentials({
    access_token: (session as any).accessToken as string,
    refresh_token: (session as any).refreshToken as string,
  });
  
  return google.gmail({ version: "v1", auth: oauth2Client });
}

// List emails sent to a specific email address
export async function listEmails(emailAddress: string, maxResults = 50) {
  const gmail = await getGmailClient();
  try {
    const res = await gmail.users.messages.list({
      userId: "me",
      q: `to:${emailAddress}`,
      maxResults,
    });
    return res.data.messages || [];
  } catch (error) {
    console.error(`Error listing emails for address ${emailAddress}:`, error);
    return [];
  }
}

// Get a single email with full body
export async function getEmail(messageId: string) {
  const gmail = await getGmailClient();
  const res = await gmail.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full",
  });
  return res.data;
}

// Mark an email as read
export async function markAsRead(messageId: string) {
  const gmail = await getGmailClient();
  return gmail.users.messages.modify({
    userId: "me",
    id: messageId,
    requestBody: {
      removeLabelIds: ["UNREAD"],
    },
  });
}

// Move email to trash
export async function trashEmail(messageId: string) {
  const gmail = await getGmailClient();
  return gmail.users.messages.trash({
    userId: "me",
    id: messageId,
  });
}

// Send or reply to an email (supports Resend if API key is present for dynamic aliases)
export async function sendEmail({
  to,
  from,
  subject,
  body,
  threadId,
  inReplyTo,
}: {
  to: string;
  from: string;
  subject: string;
  body: string;
  threadId?: string;
  inReplyTo?: string;
}) {
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to,
          subject,
          html: body,
          headers: {
            ...(inReplyTo ? { "In-Reply-To": inReplyTo, "References": inReplyTo } : {}),
          },
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || "Failed to send email via Resend");
      }
      return res.json();
    } catch (error) {
      console.error("Error sending via Resend, falling back to Gmail API:", error);
    }
  }

  // Fallback: Send via Gmail API
  const gmail = await getGmailClient();
  const headers = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    inReplyTo ? `In-Reply-To: ${inReplyTo}` : "",
    inReplyTo ? `References: ${inReplyTo}` : "",
    "Content-Type: text/html; charset=utf-8",
    "MIME-Version: 1.0",
  ].filter(Boolean).join("\r\n");

  const raw = Buffer.from(`${headers}\r\n\r\n${body}`)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  return gmail.users.messages.send({
    userId: "me",
    requestBody: { raw, threadId },
  });
}

// Discover inboxes dynamically from recent messages matching domain
export async function discoverInboxes(domain: string) {
  const gmail = await getGmailClient();
  try {
    const res = await gmail.users.messages.list({
      userId: "me",
      q: `to:${domain}`,
      maxResults: 50, // Scan recent 50 emails
    });

    const messages = res.data.messages || [];
    const foundAddresses = new Set<string>();

    await Promise.all(
      messages.map(async (m) => {
        try {
          const detail = await gmail.users.messages.get({
            userId: "me",
            id: m.id!,
            format: "metadata",
            metadataHeaders: ["To"],
          });
          const headers = detail.data.payload?.headers || [];
          const toValue = headers.find((h) => h.name && h.name.toLowerCase() === "to")?.value || "";
          
          const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
          const matches = toValue.match(emailRegex) || [];
          for (const email of matches) {
            const cleanEmail = email.toLowerCase().trim();
            if (cleanEmail.endsWith(`@${domain.toLowerCase()}`)) {
              foundAddresses.add(cleanEmail);
            }
          }
        } catch (e) {
          // Ignore retrieval error for single message
        }
      })
    );

    const colors = [
      '#6366f1', // Indigo
      '#10b981', // Emerald
      '#f59e0b', // Amber
      '#ef4444', // Red
      '#3b82f6', // Blue
      '#8b5cf6', // Violet
      '#ec4899', // Pink
    ];

    const list = Array.from(foundAddresses).map((address, index) => {
      const username = address.split("@")[0];
      const label = username.charAt(0).toUpperCase() + username.slice(1);
      return {
        address,
        label,
        gmailTag: username,
        gmailLabel: `inbox/${username}`,
        color: colors[index % colors.length],
      };
    });

    // Fallback default inboxes if list is empty
    const defaultTags = (process.env.MANAGED_INBOXES || "sales,support,billing,info").split(",");
    defaultTags.forEach((tag) => {
      const trimmed = tag.trim().toLowerCase();
      const addr = `${trimmed}@${domain}`;
      if (!list.some((item) => item.address === addr)) {
        const label = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
        list.push({
          address: addr,
          label,
          gmailTag: trimmed,
          gmailLabel: `inbox/${trimmed}`,
          color: colors[list.length % colors.length],
        });
      }
    });

    return list;
  } catch (error) {
    console.error("Error discovering inboxes:", error);
    return [];
  }
}
