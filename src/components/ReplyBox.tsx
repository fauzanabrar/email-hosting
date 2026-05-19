"use client";

import { useState } from "react";
import { Send, Loader2, Minimize2 } from "lucide-react";
import { toast } from "sonner";
import { Email } from "@/types/email";

interface ReplyBoxProps {
  originalEmail: Email;
  inboxAddress: string;
  onSuccess: () => void;
}

export default function ReplyBox({ originalEmail, inboxAddress, onSuccess }: ReplyBoxProps) {
  const [body, setBody] = useState("");
  const [isSending, setIsSending] = useState(false);

  // Helper to extract email from "Name <email@domain.com>"
  const extractEmailAddress = (fromStr: string) => {
    if (!fromStr) return "";
    const match = fromStr.match(/<([^>]+)>/);
    return match ? match[1] : fromStr.trim();
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) {
      toast.error("Please enter a reply message");
      return;
    }

    setIsSending(true);
    try {
      const recipient = extractEmailAddress(originalEmail.from);
      const subject = originalEmail.subject?.toLowerCase().startsWith("re:")
        ? originalEmail.subject
        : `Re: ${originalEmail.subject || ""}`;

      // Quote original email body
      const cleanReplyText = body.replace(/\n/g, "<br />");
      const quotedBody = `
        <div>${cleanReplyText}</div>
        <br />
        <hr style="border:none;border-top:1px solid #cbd5e1;margin:20px 0;" />
        <div style="color:#64748b;font-size:12px;">
          <b>From:</b> ${originalEmail.from}<br />
          <b>Sent:</b> ${originalEmail.date}<br />
          <b>To:</b> ${originalEmail.to}<br />
          <b>Subject:</b> ${originalEmail.subject}<br />
        </div>
        <br />
        <blockquote style="margin:0 0 0 0.8ex;border-left:1px #ccc solid;padding-left:1ex;">
          ${originalEmail.body || originalEmail.snippet || ""}
        </blockquote>
      `;

      const res = await fetch("/api/emails/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: recipient,
          from: inboxAddress,
          subject: subject,
          body: quotedBody,
          threadId: originalEmail.threadId,
          inReplyTo: originalEmail.messageId,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to send reply");
      }

      toast.success("Reply sent successfully!");
      setBody("");
      onSuccess();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to send reply. Check Send As configuration.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <form onSubmit={handleSendReply} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden p-4 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-2">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Replying as <span className="text-indigo-600 dark:text-indigo-400 font-sans lowercase">{inboxAddress}</span>
        </span>
        <span className="text-xs text-slate-500">
          to: {extractEmailAddress(originalEmail.from)}
        </span>
      </div>

      <textarea
        placeholder="Type your reply here..."
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={6}
        disabled={isSending}
        className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-200 placeholder-slate-450 dark:placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition duration-150 resize-none font-sans leading-relaxed disabled:opacity-50"
      />

      <div className="flex justify-end gap-2">
        <button
          type="submit"
          disabled={isSending}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 active:scale-95 transition-all duration-200 disabled:opacity-50"
        >
          {isSending ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              Send Reply
            </>
          )}
        </button>
      </div>
    </form>
  );
}
