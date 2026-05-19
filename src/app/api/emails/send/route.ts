import { NextRequest, NextResponse } from "next/server";
import { sendEmail } from "@/lib/gmail";

export async function POST(req: NextRequest) {
  try {
    const { to, from, subject, body, threadId, inReplyTo } = await req.json();
    
    if (!to || !from || !subject || !body) {
      return NextResponse.json(
        { error: "Missing required fields (to, from, subject, body)" },
        { status: 400 }
      );
    }
    
    await sendEmail({ to, from, subject, body, threadId, inReplyTo });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("API POST send email error:", error);
    return NextResponse.json({ error: error.message || "Failed to send email" }, { status: 500 });
  }
}
