"use client";

import React, { useEffect, useState } from "react";
import EmailList from "@/components/EmailList";
import ComposeModal from "@/components/ComposeModal";
import { Plus, MailOpen, RefreshCw, Loader2, Sparkles } from "lucide-react";
import { Email, InboxConfig } from "@/types/email";
import { toast } from "sonner";

export default function InboxPage({ params }: { params: Promise<{ address: string }> }) {
  const resolvedParams = React.use(params);
  const activeAddressTag = resolvedParams.address;
  
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [inboxConfig, setInboxConfig] = useState<InboxConfig | null>(null);

  // Dynamic configuration resolver
  useEffect(() => {
    const resolveConfig = async () => {
      let domainName = "yourdomain.com";
      let allList: InboxConfig[] = [];
      
      try {
        const res = await fetch("/api/inboxes");
        if (res.ok) {
          const data = await res.json();
          allList = data.inboxes || [];
          domainName = data.domain || "yourdomain.com";
        }
      } catch (e) {
        console.error("Failed to load dynamic configurations:", e);
      }

      // Load custom
      const saved = localStorage.getItem("custom_inboxes");
      if (saved) {
        try {
          const custom = JSON.parse(saved);
          allList = [...allList, ...custom];
        } catch (e) {
          console.error(e);
        }
      }

      const found = allList.find((i) => i.gmailTag === activeAddressTag);
      if (found) {
        setInboxConfig(found);
      } else {
        // Instantly generate matching virtual configuration on the fly
        const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899'];
        const hash = activeAddressTag.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const fallback: InboxConfig = {
          address: `${activeAddressTag}@${domainName}`,
          label: activeAddressTag.charAt(0).toUpperCase() + activeAddressTag.slice(1),
          gmailTag: activeAddressTag,
          gmailLabel: `inbox/${activeAddressTag}`,
          color: colors[Math.abs(hash) % colors.length],
        };
        setInboxConfig(fallback);
      }
    };

    resolveConfig();
  }, [activeAddressTag]);

  const fetchEmails = async (showRefreshToast = false) => {
    if (showRefreshToast) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch(`/api/emails?inbox=${activeAddressTag}`);
      if (!res.ok) throw new Error("Failed to load emails");
      const data = await res.json();
      setEmails(data);
      if (showRefreshToast) {
        toast.success("Inbox refreshed");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load inbox messages");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEmails();
  }, [activeAddressTag]);

  return (
    <main className="flex-1 flex h-full min-w-0 bg-white dark:bg-slate-950/20 overflow-hidden">
      {/* Middle Pane: Email List */}
      <div className="flex flex-col flex-shrink-0 h-full border-r border-slate-200 dark:border-slate-800">
        {/* Header */}
        <header className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/10 flex items-center justify-between gap-4 w-96">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight capitalize">
              {inboxConfig?.label || activeAddressTag}
            </h2>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              {emails.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => fetchEmails(true)}
              disabled={loading || refreshing}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition duration-150 disabled:opacity-50"
              title="Refresh Inbox"
            >
              {refreshing ? (
                <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
            </button>
            <button
              onClick={() => setIsComposeOpen(true)}
              className="h-9 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 shadow-md shadow-indigo-500/10"
            >
              <Plus className="w-3.5 h-3.5" />
              Compose
            </button>
          </div>
        </header>

        {/* EmailList */}
        <div className="flex-1 overflow-hidden">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
              <span className="text-xs font-medium">Fetching messages...</span>
            </div>
          ) : (
            <EmailList emails={emails} inbox={activeAddressTag} />
          )}
        </div>
      </div>

      {/* Right Pane: Empty State View */}
      <div className="hidden lg:flex flex-1 flex-col items-center justify-center bg-slate-50 dark:bg-slate-950/40 relative">
        {/* Glow decoration */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="flex flex-col items-center max-w-sm text-center p-6 space-y-4 z-10 select-none">
          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-600 shadow-xl shadow-black/5 dark:shadow-black/20">
            <MailOpen className="w-6 h-6 text-slate-400 dark:text-slate-500" />
          </div>
          <div className="space-y-1">
            <h3 className="font-semibold text-slate-800 dark:text-slate-200 text-sm">No message selected</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Select an email from the list to view its contents, write a reply, or manage the thread.
            </p>
          </div>
          <button
            onClick={() => setIsComposeOpen(true)}
            className="h-9 px-4 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            Send a new message
          </button>
        </div>
      </div>

      {/* Compose Email Modal */}
      {inboxConfig && (
        <ComposeModal
          isOpen={isComposeOpen}
          onClose={() => setIsComposeOpen(false)}
          defaultFromTag={activeAddressTag}
        />
      )}
    </main>
  );
}
