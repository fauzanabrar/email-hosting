"use client";

import { useState, useEffect, useRef } from "react";
import { Reply, Trash2, Calendar, User, ArrowLeft, Loader2, MailOpen } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import ReplyBox from "@/components/ReplyBox";
import { Email, InboxConfig } from "@/types/email";

interface EmailViewProps {
  emailId: string;
  inboxConfig: InboxConfig;
}

export default function EmailView({ emailId, inboxConfig }: EmailViewProps) {
  const router = useRouter();
  const [email, setEmail] = useState<Email | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showReply, setShowReply] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Fetch email details
  useEffect(() => {
    setLoading(true);
    setShowReply(false);
    fetch(`/api/emails/${emailId}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load email");
        return res.json();
      })
      .then((data) => {
        setEmail(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        toast.error("Failed to load email details");
        setLoading(false);
      });
  }, [emailId]);

  // Handle Resize of Safe HTML Iframe dynamically using message passing
  useEffect(() => {
    if (!email?.body) return;

    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === "resize-iframe" && event.data.emailId === emailId) {
        if (iframeRef.current) {
          iframeRef.current.style.height = `${event.data.height + 20}px`;
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [email, emailId]);

  const emailHtml = email?.body ? `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            font-size: 14px;
            line-height: 1.6;
            color: #1e293b;
            margin: 0;
            padding: 16px;
            word-break: break-word;
            background-color: #ffffff;
          }
          a { color: #4f46e5; text-decoration: underline; }
          img { max-width: 100%; height: auto; display: block; margin: 8px 0; }
          blockquote {
            border-left: 3px solid #cbd5e1;
            margin: 0 0 0 8px;
            padding-left: 12px;
            color: #64748b;
          }
          pre {
            background-color: #f1f5f9;
            padding: 8px;
            border-radius: 4px;
            overflow-x: auto;
          }
        </style>
      </head>
      <body>
        ${email.body}
        <script>
          function sendHeight() {
            window.parent.postMessage({
              type: "resize-iframe",
              emailId: "${emailId}",
              height: document.body.scrollHeight
            }, "*");
          }
          window.addEventListener("load", sendHeight);
          window.addEventListener("resize", sendHeight);
          setTimeout(sendHeight, 500);
          setTimeout(sendHeight, 1500);
          setTimeout(sendHeight, 3000);
        </script>
      </body>
    </html>
  ` : "";

  // Handle Delete
  const handleDelete = async () => {
    if (!confirm("Are you sure you want to move this email to trash?")) return;
    setIsDeleting(true);
    
    try {
      const res = await fetch(`/api/emails/${emailId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete email");
      toast.success("Email moved to trash");
      router.push(`/inbox/${inboxConfig.gmailTag}`);
      router.refresh();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete email");
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-3 bg-slate-50 dark:bg-slate-950/20">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-sm font-medium">Loading email details...</p>
      </div>
    );
  }

  if (!email) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-slate-500 gap-2 bg-slate-50 dark:bg-slate-950/20">
        <MailOpen className="w-8 h-8 text-slate-400 dark:text-slate-600" />
        <p className="text-sm font-medium">No email selected</p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50/50 dark:bg-slate-900/50 overflow-y-auto">
      {/* Header Actions */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900/40 shrink-0 sticky top-0 z-10 backdrop-blur-md">
        <button
          onClick={() => router.push(`/inbox/${inboxConfig.gmailTag}`)}
          className="md:hidden flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex items-center gap-2 ml-auto">
          <button
            onClick={() => setShowReply(!showReply)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all duration-200
              ${
                showReply
                  ? "bg-indigo-600 border-indigo-500 text-white"
                  : "border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
          >
            <Reply className="w-3.5 h-3.5" /> Reply
          </button>
          
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border border-transparent text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-all duration-200 disabled:opacity-50"
          >
            {isDeleting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            Delete
          </button>
        </div>
      </div>

      {/* Email Body Area */}
      <div className="p-6 max-w-4xl w-full mx-auto space-y-6">
        {/* Title */}
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight leading-snug">
            {email.subject || "(No Subject)"}
          </h2>
          <div className="flex items-center gap-2">
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: `${inboxConfig.color}20`,
                color: inboxConfig.color,
                border: `1px solid ${inboxConfig.color}30`,
              }}
            >
              {inboxConfig.label}
            </span>
          </div>
        </div>

        {/* Sender details */}
        <div className="flex items-start gap-3 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
          <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-300 font-bold">
            {email.from ? email.from.charAt(0).toUpperCase() : "?"}
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex justify-between items-start gap-2">
              <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                {email.from}
              </span>
              <span className="text-xs text-slate-500 shrink-0">
                {email.date}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              to: {email.to}
            </p>
          </div>
        </div>

        {/* Message Content Frame */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden min-h-[300px]">
          {email.body ? (
            <iframe
              ref={iframeRef}
              srcDoc={emailHtml}
              sandbox="allow-popups allow-popups-to-escape-sandbox allow-scripts"
              className="w-full border-none block"
              style={{ minHeight: "350px", height: "auto" }}
            />
          ) : (
            <div className="p-8 text-slate-500 text-sm text-center">
              This message has no content.
            </div>
          )}
        </div>

        {/* Reply Section */}
        {showReply && (
          <div className="pt-4 animate-in fade-in slide-in-from-bottom-3 duration-250">
            <ReplyBox
              originalEmail={email}
              inboxAddress={inboxConfig.address}
              onSuccess={() => {
                setShowReply(false);
                toast.success("Reply sent successfully");
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
