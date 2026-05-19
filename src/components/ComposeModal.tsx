"use client";

import { useState, useEffect } from "react";
import { X, Send, Loader2 } from "lucide-react";
import { InboxConfig } from "@/types/email";
import { toast } from "sonner";

interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultFromTag?: string;
}

export default function ComposeModal({ isOpen, onClose, defaultFromTag }: ComposeModalProps) {
  const [to, setTo] = useState("");
  const [inboxes, setInboxes] = useState<InboxConfig[]>([]);
  const [from, setFrom] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const fetchAll = async () => {
      let list: InboxConfig[] = [];
      try {
        const res = await fetch("/api/inboxes");
        if (res.ok) {
          const data = await res.json();
          list = data.inboxes || [];
        }
      } catch (e) {
        console.error("Failed to load inboxes for modal:", e);
      }

      // Load custom
      const saved = localStorage.getItem("custom_inboxes");
      if (saved) {
        try {
          const custom = JSON.parse(saved);
          list = [...list, ...custom];
        } catch (e) {
          console.error(e);
        }
      }

      setInboxes(list);

      // Set default from address
      const matched = list.find((i) => i.gmailTag === defaultFromTag);
      setFrom(matched ? matched.address : list[0]?.address || "");
    };

    fetchAll();
  }, [isOpen, defaultFromTag]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!to || !from || !subject || !body) {
      toast.error("Please fill in all fields");
      return;
    }

    setIsSending(true);
    try {
      // Wrap body in HTML paragraph tags if it's plain text
      const htmlBody = body.replace(/\n/g, "<br />");
      
      const res = await fetch("/api/emails/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to,
          from,
          subject,
          body: `<div>${htmlBody}</div>`,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to send email");
      }

      toast.success("Email sent successfully!");
      setTo("");
      setSubject("");
      setBody("");
      onClose();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to send email. Ensure 'Send As' is verified.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200"
        role="dialog"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <h3 className="font-bold text-slate-900 dark:text-white text-base">New Message</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* From Select */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="from" className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              From
            </label>
            <select
              id="from"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              disabled={isSending}
              className="w-full h-10 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition duration-150 disabled:opacity-50"
            >
              {inboxes.map((inbox) => (
                <option key={inbox.address} value={inbox.address}>
                  {inbox.label} &lt;{inbox.address}&gt;
                </option>
              ))}
            </select>
          </div>

          {/* To Input */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="to" className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              To
            </label>
            <input
              id="to"
              type="email"
              placeholder="recipient@example.com"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              required
              disabled={isSending}
              className="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition duration-150 disabled:opacity-50"
            />
          </div>

          {/* Subject Input */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="subject" className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Subject
            </label>
            <input
              id="subject"
              type="text"
              placeholder="Enter subject line"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              disabled={isSending}
              className="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition duration-150 disabled:opacity-50"
            />
          </div>

          {/* Body Textarea */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="body" className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Message Body
            </label>
            <textarea
              id="body"
              placeholder="Write your email here..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              disabled={isSending}
              rows={8}
              className="w-full p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition duration-150 resize-none font-sans leading-relaxed disabled:opacity-50"
            />
          </div>

          {/* Submit Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSending}
              className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending}
              className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md shadow-indigo-500/20 active:scale-95 transition disabled:opacity-50"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Send Message
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
