import { NextRequest, NextResponse } from "next/server";
import { listEmails, getEmail } from "@/lib/gmail";

export async function GET(req: NextRequest) {
  try {
    const inbox = req.nextUrl.searchParams.get("inbox");
    if (!inbox) {
      return NextResponse.json({ error: "Inbox parameter required" }, { status: 400 });
    }

    const domain = process.env.DOMAIN || "yourdomain.com";
    const emailAddress = inbox.includes("@") ? inbox.trim() : `${inbox.trim()}@${domain}`;

    const messages = await listEmails(emailAddress);

    // Fetch headers for previews (limit to top 30 messages)
    const emails = await Promise.all(
      messages.slice(0, 30).map(async (m) => {
        try {
          const full = await getEmail(m.id!);
          const headers = full.payload?.headers || [];
          const get = (name: string) => headers.find((h) => h.name && h.name.toLowerCase() === name.toLowerCase())?.value || "";
          return {
            id: m.id,
            threadId: full.threadId,
            from: get("From"),
            to: get("To"),
            subject: get("Subject"),
            date: get("Date"),
            snippet: full.snippet || "",
            read: !full.labelIds?.includes("UNREAD"),
          };
        } catch (err) {
          console.error(`Error loading details for message ${m.id}:`, err);
          return null;
        }
      })
    );

    return NextResponse.json(emails.filter((e) => e !== null));
  } catch (error: any) {
    console.error("API GET emails error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch emails" }, { status: 500 });
  }
}
