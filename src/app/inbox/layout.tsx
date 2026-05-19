import Sidebar from "@/components/Sidebar";

export default function InboxLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans">
      <Sidebar />
      <div className="flex flex-1 h-full min-w-0 overflow-hidden">
        {children}
      </div>
    </div>
  );
}
