"use client";

import React, { useEffect, useState, useMemo } from "react";
import { UserPlus, Trash2, Mail, Shield, ShieldAlert, Search, ExternalLink, ArrowRight, User, Loader2 } from "lucide-react";
import { InboxConfig } from "@/types/email";
import { toast } from "sonner";
import Link from "next/link";

export default function UsersManagementPage() {
  const [domain, setDomain] = useState("yourdomain.com");
  const [inboxes, setInboxes] = useState<InboxConfig[]>([]);
  const [customInboxes, setCustomInboxes] = useState<InboxConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Form states
  const [newAlias, setNewAlias] = useState("");
  const [newLabel, setNewLabel] = useState("");

  const fetchInboxes = async () => {
    try {
      const res = await fetch("/api/inboxes");
      if (!res.ok) throw new Error("Failed to load inboxes");
      const data = await res.json();
      if (data) {
        setInboxes(data.inboxes || []);
        setDomain(data.domain || "yourdomain.com");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to load discovered aliases");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInboxes();

    // Load custom inboxes
    const saved = localStorage.getItem("custom_inboxes");
    if (saved) {
      try {
        setCustomInboxes(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleCreateAlias = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlias.trim()) {
      toast.error("Please enter an alias name");
      return;
    }

    const tag = newAlias.trim().toLowerCase().replace(/[^a-z0-9.-]/g, "");
    if (!tag) {
      toast.error("Invalid alias name");
      return;
    }

    const emailAddress = `${tag}@${domain}`;
    
    // Check duplicates
    const exists = 
      inboxes.some((i) => i.address.toLowerCase() === emailAddress) ||
      customInboxes.some((i) => i.address.toLowerCase() === emailAddress);

    if (exists) {
      toast.error(`Alias ${emailAddress} already exists!`);
      return;
    }

    const colors = [
      '#6366f1', // Indigo
      '#10b981', // Emerald
      '#f59e0b', // Amber
      '#ef4444', // Red
      '#3b82f6', // Blue
      '#8b5cf6', // Violet
      '#ec4899', // Pink
    ];
    const colorIndex = (inboxes.length + customInboxes.length) % colors.length;

    const labelName = newLabel.trim() || (tag.charAt(0).toUpperCase() + tag.slice(1));

    const newInbox: InboxConfig = {
      address: emailAddress,
      label: labelName,
      gmailTag: tag,
      gmailLabel: `inbox/${tag}`,
      color: colors[colorIndex],
    };

    const updated = [...customInboxes, newInbox];
    setCustomInboxes(updated);
    localStorage.setItem("custom_inboxes", JSON.stringify(updated));

    // Dispatch custom event to sync sidebar instantly
    window.dispatchEvent(new Event("storage"));

    setNewAlias("");
    setNewLabel("");
    toast.success(`Virtual email alias ${emailAddress} created!`);
  };

  const handleRemoveAlias = (tag: string) => {
    if (!confirm("Are you sure you want to remove this virtual alias?")) return;

    const updated = customInboxes.filter((i) => i.gmailTag !== tag);
    setCustomInboxes(updated);
    localStorage.setItem("custom_inboxes", JSON.stringify(updated));

    // Dispatch custom event to sync sidebar instantly
    window.dispatchEvent(new Event("storage"));

    toast.success("Virtual alias removed successfully");
  };

  // Combine lists
  const allAliases = useMemo(() => {
    const customWithFlag = customInboxes.map((i) => ({ ...i, type: "custom" as const }));
    const discoveredWithFlag = inboxes.map((i) => ({ ...i, type: "discovered" as const }));
    return [...discoveredWithFlag, ...customWithFlag];
  }, [inboxes, customInboxes]);

  // Filter
  const filteredAliases = useMemo(() => {
    if (!searchQuery.trim()) return allAliases;
    const q = searchQuery.toLowerCase().trim();
    return allAliases.filter(
      (a) => a.address.toLowerCase().includes(q) || a.label.toLowerCase().includes(q)
    );
  }, [allAliases, searchQuery]);

  return (
    <div className="flex-1 h-full bg-slate-50 dark:bg-slate-950/20 overflow-y-auto p-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
              <User className="w-8 h-8 text-indigo-500" />
              Manage Users & Email Aliases
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Create and manage dynamic virtual addresses mapping to <span className="font-mono text-slate-700 dark:text-slate-300">*@{domain}</span>.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Create New Alias Form */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-indigo-500" />
                Create Virtual User / Alias
              </h2>
              
              <form onSubmit={handleCreateAlias} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Email Alias (Local part)
                  </label>
                  <div className="flex items-center bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden focus-within:border-indigo-500/50">
                    <input
                      type="text"
                      placeholder="e.g. john"
                      value={newAlias}
                      onChange={(e) => setNewAlias(e.target.value)}
                      required
                      className="w-full h-10 px-3 bg-transparent text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
                    />
                    <span className="bg-slate-100 dark:bg-slate-900 text-slate-500 text-xs px-3 py-2 border-l border-slate-200 dark:border-slate-800 shrink-0 font-mono">
                      @{domain}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Custom Label / Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. John Doe (Optional)"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    className="w-full h-10 px-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-indigo-500/50"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-10 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition active:scale-[0.98] shadow-md shadow-indigo-500/10 flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-4 h-4" />
                  Add Virtual Address
                </button>
              </form>
            </div>

            {/* Note Panel */}
            <div className="bg-blue-500/5 border border-blue-500/10 rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-2">
                <Shield className="w-4 h-4" /> Catch-All Forwarding
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Since Cloudflare forwards all mail matching <span className="font-semibold text-slate-700 dark:text-slate-300">*@{domain}</span> to your master Gmail, emails sent to these addresses will land in MailHub automatically.
              </p>
            </div>
          </div>

          {/* Right Column: Existing Aliases List */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col min-h-[400px]">
              
              {/* Search list header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Active Email Accounts / Aliases ({allAliases.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Discovered automatically from inbound headers or registered by you.
                  </p>
                </div>
                
                <div className="relative w-full md:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search aliases..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-9 pl-9 pr-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* List */}
              {loading ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 py-12 gap-3">
                  <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                  <span className="text-xs">Fetching active aliases...</span>
                </div>
              ) : filteredAliases.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-16 gap-2 text-center">
                  <Mail className="w-10 h-10 text-slate-300 dark:text-slate-700" />
                  <p className="text-sm font-semibold">No aliases found</p>
                  <p className="text-xs text-slate-500">Try creating a new one or clear search filter.</p>
                </div>
              ) : (
                <div className="space-y-3 flex-1 overflow-y-auto">
                  {filteredAliases.map((alias) => (
                    <div
                      key={alias.address}
                      className="group flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800/40 rounded-xl hover:border-slate-300 dark:hover:border-slate-700 transition"
                    >
                      <div className="flex items-center gap-3.5 min-w-0 pr-6">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                          style={{ backgroundColor: alias.color }}
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {alias.label}
                          </span>
                          <span className="text-xs text-slate-500 font-mono truncate">
                            {alias.address}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {/* Type indicator */}
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium border
                          ${
                            alias.type === "discovered"
                              ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20"
                              : "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-500/20"
                          }`}
                        >
                          {alias.type === "discovered" ? "Auto-Discovered" : "Custom User"}
                        </span>

                        {/* View Inbox Link */}
                        <Link
                          href={`/inbox/${alias.gmailTag}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition"
                          title="Open Inbox"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>

                        {/* Delete button (custom only) */}
                        {alias.type === "custom" ? (
                          <button
                            onClick={() => handleRemoveAlias(alias.gmailTag)}
                            className="p-2 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition"
                            title="Remove Alias"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="w-8 h-8" /> // Spacer
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
