import { NextResponse } from "next/server";
import { discoverInboxes } from "@/lib/gmail";

export async function GET() {
  try {
    const domain = process.env.DOMAIN || "yourdomain.com";
    const inboxes = await discoverInboxes(domain);
    return NextResponse.json({
      domain,
      inboxes,
    });
  } catch (error: any) {
    console.error("API GET inboxes error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch inboxes" }, { status: 500 });
  }
}
