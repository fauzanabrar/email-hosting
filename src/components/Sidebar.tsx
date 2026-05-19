"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Mail, LogOut, User, Plus, Trash2, Loader2, Check, X, Sun, Moon } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { InboxConfig } from "@/types/email";
import { useTheme } from "next-themes";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [domain, setDomain] = useState("yourdomain.com");
  const [inboxes, setInboxes] = useState<InboxConfig[]>([]);
  const [customInboxes, setCustomInboxes] = useState<InboxConfig[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [newInboxName, setNewInboxName] = useState("");

  const fetchDiscoveredInboxes = async () => {
    try {
      const res = await fetch("/api/inboxes");
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      if (data && data.inboxes) {
        setInboxes(data.inboxes);
        setDomain(data.domain || "yourdomain.com");
      }
    } catch (err) {
      console.error("Failed to load dynamic inboxes:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    fetchDiscoveredInboxes();

    const loadCustom = () => {
      const saved = localStorage.getItem("custom_inboxes");
      if (saved) {
        try {
          setCustomInboxes(JSON.parse(saved));
        } catch (e) {
          console.error(e);
        }
      } else {
        setCustomInboxes([]);
      }
    };

    loadCustom();

    // Sync across same-tab triggers and multi-tab actions
    window.addEventListener("storage", loadCustom);
    window.addEventListener("custom-inbox-change", loadCustom);

    return () => {
      window.removeEventListener("storage", loadCustom);
      window.removeEventListener("custom-inbox-change", loadCustom);
    };
  }, []);

  const handleAddInbox = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInboxName.trim()) return;

    // Sanitize tag name (lowercase, alphanumeric)
    const tag = newInboxName.trim().toLowerCase().replace(/[^a-z0-9.-]/g, "");
    if (!tag) return;

    const emailAddress = `${tag}@${domain}`;
    
    // Check if it already exists
    const exists = 
      inboxes.some((i) => i.address.toLowerCase() === emailAddress) ||
      customInboxes.some((i) => i.address.toLowerCase() === emailAddress);

    if (exists) {
      // Just redirect to it
      router.push(`/inbox/${tag}`);
      setNewInboxName("");
      setShowAddForm(false);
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

    const newInbox: InboxConfig = {
      address: emailAddress,
      label: tag.charAt(0).toUpperCase() + tag.slice(1),
      gmailTag: tag,
      gmailLabel: `inbox/${tag}`,
      color: colors[colorIndex],
    };

    const updatedCustom = [...customInboxes, newInbox];
    setCustomInboxes(updatedCustom);
    localStorage.setItem("custom_inboxes", JSON.stringify(updatedCustom));
    
    setNewInboxName("");
    setShowAddForm(false);
    router.push(`/inbox/${tag}`);
  };

  const handleRemoveCustomInbox = (tag: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const updated = customInboxes.filter((i) => i.gmailTag !== tag);
    setCustomInboxes(updated);
    localStorage.setItem("custom_inboxes", JSON.stringify(updated));

    // Redirect to default if we deleted active one
    if (pathname.includes(`/inbox/${tag}`)) {
      const defaultTag = inboxes[0]?.gmailTag || "sales";
      router.push(`/inbox/${defaultTag}`);
    }
  };

  const allInboxes = [...inboxes, ...customInboxes];

  return (
    <aside className="w-72 h-screen bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between select-none shrink-0">
      {/* Top Section */}
      <div className="p-6 flex flex-col gap-6 overflow-y-auto flex-1">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Mail className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 dark:text-white text-lg tracking-tight">MailHub</h1>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium px-1.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
              Catch-All Active
            </span>
          </div>
        </div>

        {/* Navigation */}
        <div className="space-y-6">
          <div className="space-y-1">
            <Link
              href="/inbox/users"
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 border
                ${
                  pathname === "/inbox/users"
                    ? "bg-indigo-50 dark:bg-indigo-600/10 border-indigo-100 dark:border-indigo-500/30 text-indigo-900 dark:text-white font-semibold shadow-sm"
                    : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50"
                }`}
            >
              <User className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="text-sm">Manage Users</span>
            </Link>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3 px-3">
              <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Virtual Inboxes
              </span>
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="p-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-300 dark:hover:bg-slate-700 transition"
                title="Add custom virtual inbox"
              >
                {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Inline Add Form */}
            {showAddForm && (
              <form onSubmit={handleAddInbox} className="px-3 mb-4 animate-in slide-in-from-top duration-150">
                <div className="relative flex items-center bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden focus-within:border-indigo-500/50">
                  <input
                    type="text"
                    placeholder="alias (e.g. random)"
                    value={newInboxName}
                    onChange={(e) => setNewInboxName(e.target.value)}
                    autoFocus
                    className="w-full h-9 pl-3 pr-8 bg-transparent text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 p-1 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition-colors"
                  >
                    <Check className="w-3 h-3" />
                  </button>
                </div>
                <div className="text-[10px] text-slate-500 mt-1 pl-1">
                  Creates: <span className="text-slate-600 dark:text-slate-400 font-mono">{newInboxName || "alias"}@{domain}</span>
                </div>
              </form>
            )}

            {/* List */}
            {loading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-slate-500 text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                <span>Loading inboxes...</span>
              </div>
            ) : (
              <nav className="flex flex-col gap-1.5">
                {allInboxes.map((inbox) => {
                  const isActive = pathname.includes(`/inbox/${inbox.gmailTag}`);
                  const isCustom = customInboxes.some((ci) => ci.gmailTag === inbox.gmailTag);

                  return (
                    <Link
                      key={inbox.gmailTag}
                      href={`/inbox/${inbox.gmailTag}`}
                      className={`group flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200 border relative
                        ${
                          isActive
                            ? "bg-indigo-50 dark:bg-indigo-600/10 border-indigo-100 dark:border-indigo-500/30 text-indigo-900 dark:text-white font-medium shadow-sm"
                            : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50"
                        }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0 pr-6">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 group-hover:scale-110 transition-transform"
                          style={{ backgroundColor: inbox.color }}
                        />
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm truncate">{inbox.label}</span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-400 truncate">
                            {inbox.address}
                          </span>
                        </div>
                      </div>

                      {/* Delete Custom Inbox Button */}
                      {isCustom && (
                        <button
                          onClick={(e) => handleRemoveCustomInbox(inbox.gmailTag, e)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition absolute right-2 top-1/2 -translate-y-1/2"
                          title="Remove custom virtual inbox"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Profile Section */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 bg-slate-100/40 dark:bg-slate-950/40 shrink-0">
        {session?.user ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {session.user.image ? (
                <div className="relative w-9 h-9 rounded-full overflow-hidden border border-slate-300 dark:border-slate-700">
                  <Image
                    src={session.user.image}
                    alt={session.user.name || "User"}
                    fill
                    sizes="36px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center border border-slate-300 dark:border-slate-700">
                  <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                </div>
              )}
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                  {session.user.name}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-500 truncate">
                  {session.user.email}
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-1 shrink-0">
              {/* Theme Toggle Button */}
              <button
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-all duration-200"
                title="Toggle Theme"
              >
                {!mounted || theme === "dark" ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              {/* Log Out */}
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 text-xs py-2 px-1">
            <span>Not authenticated</span>
            <Link
              href="/login"
              className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
            >
              Log In
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
