import { NextRequest, NextResponse } from "next/server";
import { getEmail, markAsRead, trashEmail } from "@/lib/gmail";

function extractBody(payload: any): string {
  if (payload?.body?.data) {
    if (payload.mimeType === "text/html") {
      return Buffer.from(payload.body.data, "base64url").toString("utf-8");
    }
    if (payload.mimeType === "text/plain") {
      const text = Buffer.from(payload.body.data, "base64url").toString("utf-8");
      return text.replace(/\n/g, "<br />");
    }
  }
  
  if (payload?.parts) {
    // Try to find HTML part first
    for (const part of payload.parts) {
      if (part.mimeType === "text/html") {
        const body = extractBody(part);
        if (body) return body;
      }
    }
    // Try to find plain text part second
    for (const part of payload.parts) {
      if (part.mimeType === "text/plain") {
        const body = extractBody(part);
        if (body) return body;
      }
    }
    // Try recursive search for any part with body data
    for (const part of payload.parts) {
      const body = extractBody(part);
      if (body) return body;
    }
  }
  
  return "";
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const email = await getEmail(id);
    
    // Automatically mark the email as read
    try {
      if (email.labelIds?.includes("UNREAD")) {
        await markAsRead(id);
      }
    } catch (readErr) {
      console.warn("Could not mark email as read automatically:", readErr);
    }
    
    const body = extractBody(email.payload);
    const headers = email.payload?.headers || [];
    const get = (name: string) => headers.find((h) => h.name && h.name.toLowerCase() === name.toLowerCase())?.value || "";

    return NextResponse.json({
      id: email.id,
      threadId: email.threadId,
      messageId: get("Message-ID") || get("Message-Id"),
      from: get("From"),
      to: get("To"),
      subject: get("Subject"),
      date: get("Date"),
      body,
      read: !email.labelIds?.includes("UNREAD"),
    });
  } catch (error: any) {
    console.error("API GET single email error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch email" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await trashEmail(id);
    return NextResponse.json({ success: true, message: "Email moved to trash" });
  } catch (error: any) {
    console.error("API DELETE email error:", error);
    return NextResponse.json({ error: error.message || "Failed to delete email" }, { status: 500 });
  }
}
