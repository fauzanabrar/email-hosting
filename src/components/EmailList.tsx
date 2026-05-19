"use client";

import Link from "next/link";
import { useState, useMemo } from "react";
import { Search, Inbox } from "lucide-react";
import { Email } from "@/types/email";

interface EmailListProps {
  emails: Email[];
  inbox: string;
  activeEmailId?: string;
}

export default function EmailList({ emails, inbox, activeEmailId }: EmailListProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredEmails = useMemo(() => {
    if (!searchQuery.trim()) return emails;
    const query = searchQuery.toLowerCase().trim();
    return emails.filter(
      (email) =>
        email.from?.toLowerCase().includes(query) ||
        email.subject?.toLowerCase().includes(query) ||
        email.snippet?.toLowerCase().includes(query)
    );
  }, [emails, searchQuery]);

  // Format Date cleanly
  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      
      // If today, show time
      if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      }
      
      // If this year, show Month Day
      if (date.getFullYear() === now.getFullYear()) {
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
      }
      
      // Otherwise show full date
      return date.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  // Get sender name only (stripping email)
  const getSenderName = (fromStr: string) => {
    if (!fromStr) return "Unknown Sender";
    const match = fromStr.match(/^"([^"]+)"|([^<]+)/);
    if (match) {
      return (match[1] || match[2] || fromStr).trim();
    }
    return fromStr;
  };

  // Get Sender Initial
  const getSenderInitial = (fromStr: string) => {
    const name = getSenderName(fromStr);
    return name.charAt(0).toUpperCase() || "?";
  };

  return (
    <div className="w-96 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full bg-white dark:bg-slate-950/40">
      {/* Search Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-900/10">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-10 pr-4 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-all duration-200"
          />
        </div>
      </div>

      {/* List Container */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/40">
        {filteredEmails.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 gap-2 p-6 text-center">
            <Inbox className="w-8 h-8 text-slate-300 dark:text-slate-600 animate-pulse" />
            <p className="text-sm font-medium">No messages found</p>
            <p className="text-xs text-slate-400 dark:text-slate-600">Try adjusting your search query</p>
          </div>
        ) : (
          filteredEmails.map((email) => {
            const isSelected = activeEmailId === email.id;
            const senderName = getSenderName(email.from);
            const senderInitial = getSenderInitial(email.from);

            return (
              <div key={email.id} className="relative">
                <Link
                  href={`/inbox/${inbox}/${email.id}`}
                  className={`flex flex-col gap-1.5 p-4 transition-all duration-150 relative border-l-2
                    ${
                      isSelected
                        ? "bg-slate-50 dark:bg-slate-900/80 border-l-indigo-500"
                        : "border-l-transparent hover:bg-slate-50/50 dark:hover:bg-slate-900/30"
                    }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {/* Avatar */}
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-xs font-bold shrink-0">
                        {senderInitial}
                      </div>
                      <span
                        className={`text-sm truncate text-slate-700 dark:text-slate-200 ${
                          !email.read ? "font-bold text-slate-900 dark:text-white" : "font-medium"
                        }`}
                      >
                        {senderName}
                      </span>
                    </div>
                    
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0 mt-0.5">
                      {formatDate(email.date)}
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span
                      className={`text-xs truncate text-slate-600 dark:text-slate-300 ${
                        !email.read ? "font-semibold text-slate-900 dark:text-white" : ""
                      }`}
                    >
                      {email.subject || "(No Subject)"}
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 line-clamp-2 leading-relaxed">
                      {email.snippet}
                    </span>
                  </div>

                  {/* Unread dot indicator */}
                  {!email.read && (
                    <span className="absolute top-4.5 right-4 w-2 h-2 rounded-full bg-indigo-500" />
                  )}
                </Link>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
