"use client";

import { useEffect, useState, ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";
import {
  LayoutDashboard, Users, Target, Megaphone, Pill, Building2, Boxes,
  ShieldCheck, GraduationCap, Landmark, BarChart3, Settings,
  Bell, LogOut, Menu, X, ChevronDown, Plus, Search, Cross,
} from "lucide-react";
import type { SessionUser } from "@/lib/auth";

const NAV: { href: string; label: string; icon: any; minRole: "EMPLOYEE" | "MANAGER" | "OWNER" }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, minRole: "EMPLOYEE" },
  { href: "/leads", label: "CRM & Leads", icon: Target, minRole: "EMPLOYEE" },
  { href: "/customers", label: "Customers", icon: Users, minRole: "EMPLOYEE" },
  { href: "/marketing", label: "Marketing & SEO", icon: Megaphone, minRole: "MANAGER" },
  { href: "/products", label: "Products & KB", icon: Pill, minRole: "EMPLOYEE" },
  { href: "/brands", label: "Brands", icon: Building2, minRole: "MANAGER" },
  { href: "/inventory", label: "Inventory", icon: Boxes, minRole: "MANAGER" },
  { href: "/compliance", label: "Rules & SOP", icon: ShieldCheck, minRole: "MANAGER" },
  { href: "/training", label: "Training", icon: GraduationCap, minRole: "EMPLOYEE" },
  { href: "/government", label: "Government", icon: Landmark, minRole: "MANAGER" },
  { href: "/reports", label: "Reports", icon: BarChart3, minRole: "MANAGER" },
  { href: "/settings", label: "Settings", icon: Settings, minRole: "OWNER" },
];

const SUBTITLES: Record<string, string> = {
  "/dashboard": "Gain insights into your pharmacy operations and leads",
  "/leads": "Manage your lead pipeline and follow-ups",
  "/customers": "Customer profiles, orders and history",
  "/marketing": "Campaigns, SEO and content planning",
  "/products": "Product knowledge base and details",
  "/brands": "Brand partnerships and performance",
  "/inventory": "Stock levels, batches and expiry tracking",
  "/compliance": "Licences, renewals and SOP compliance",
  "/training": "Staff training modules and quizzes",
  "/government": "Inspections, notices and regulatory tracking",
  "/reports": "Revenue, ROI and team performance reports",
  "/settings": "Users, roles, permissions and integrations",
};

const RANK = { EMPLOYEE: 0, MANAGER: 1, OWNER: 2 };
const ROLE_LABEL: Record<string, string> = { OWNER: "Owner", MANAGER: "Manager", EMPLOYEE: "Staff" };

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const [userMenu, setUserMenu] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.user) router.push("/login");
        else setUser(d.user);
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => { setNotifs(d.notifications || []); setUnread(d.unread || 0); })
      .catch(() => {});
  }, [user]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: "all" }) });
    setUnread(0);
    setNotifs((n) => n.map((x) => ({ ...x, read: true })));
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-brand-cream"><div className="animate-spin rounded-full h-10 w-10 border-4 border-brand-orange border-t-transparent" /></div>;
  }
  if (!user) return null;

  const visibleNav = NAV.filter((n) => RANK[user.role] >= RANK[n.minRole]);
  const current = visibleNav.find((n) => pathname.startsWith(n.href)) || visibleNav[0];
  const pageTitle = current?.href === "/dashboard" ? "Dashboard Overview" : current?.label;
  const pageSubtitle = SUBTITLES[current?.href || ""] || "";
  const initials = user.name.split(" ").map((w) => w[0]).slice(0, 2).join("");

  const sidebarContent = (
    <>
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-brand-line">
        <div className="w-9 h-9 rounded-xl bg-brand-orange flex items-center justify-center text-white shadow-[0_4px_12px_-2px_rgba(242,101,34,0.45)]">
          <Cross size={17} strokeWidth={2.5} />
        </div>
        <div>
          <p className="font-bold text-brand-espresso leading-tight">PharmaCRM</p>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest">Business Suite</p>
        </div>
        <button className="lg:hidden ml-auto p-2 rounded-lg hover:bg-brand-peach text-slate-500" onClick={() => setSidebarOpen(false)}>
          <X size={18} />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {visibleNav.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href} href={item.href} onClick={() => setSidebarOpen(false)}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200 ${
                active
                  ? "bg-brand-espresso text-white shadow-sm"
                  : "text-slate-600 hover:bg-brand-peach hover:text-brand-orange"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="activeNavPill"
                  className="absolute inset-0 rounded-xl bg-brand-espresso"
                  transition={{ duration: 0.22, ease: "easeOut" }}
                />
              )}
              <item.icon size={16} className={`relative shrink-0 ${active ? "text-brand-orange" : ""}`} />
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-brand-line">
        <div className="rounded-xl bg-white border border-brand-line px-3 py-3 flex items-center gap-3 shadow-[0_2px_8px_rgba(30,25,22,0.04)]">
          <div className="relative">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-orange to-amber-500 flex items-center justify-center text-white text-sm font-bold">
              {initials}
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-brand-espresso truncate">{user.name}</p>
            <p className="text-xs text-slate-500">{ROLE_LABEL[user.role] || user.role}</p>
          </div>
          <button onClick={logout} className="p-2 rounded-lg hover:bg-brand-peach text-slate-500 transition-colors" title="Logout"><LogOut size={16} /></button>
        </div>
      </div>
    </>
  );

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex bg-brand-cream">
      {/* Sidebar (desktop) */}
      <aside className="hidden lg:flex w-64 flex-col bg-white border-r border-brand-line shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>
      {/* Sidebar (mobile drawer) */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 flex flex-col bg-white border-r border-brand-line shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 flex items-center gap-3 px-4 sm:px-6 border-b border-brand-line bg-white/90 backdrop-blur sticky top-0 z-30">
          <button className="lg:hidden p-2 rounded-lg hover:bg-brand-peach text-slate-600" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold text-brand-espresso truncate leading-tight">{pageTitle}</h1>
            {pageSubtitle && <p className="hidden sm:block text-xs text-slate-400 truncate">{pageSubtitle}</p>}
          </div>
          <div className="flex-1" />
          <div className="hidden md:flex items-center gap-2 rounded-xl border border-brand-line bg-brand-cream/60 px-3 py-1.5 w-52">
            <Search size={14} className="text-slate-400" />
            <input placeholder="Search anything..." className="bg-transparent text-[13px] text-slate-700 placeholder:text-slate-400 outline-none w-full" />
          </div>
          <span className="hidden lg:inline-flex items-center rounded-full border border-brand-line bg-white px-3 py-1 text-[11px] font-medium text-slate-500 tabular-nums">
            {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
          </span>
          {/* Notifications */}
          <div className="relative">
            <button onClick={() => setNotifOpen(!notifOpen)} className="relative p-2 rounded-xl hover:bg-brand-peach text-slate-600 transition-colors">
              <Bell size={18} />
              {unread > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-brand-orange ring-2 ring-white" />}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl bg-white border border-brand-line shadow-xl z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-brand-line">
                  <p className="text-sm font-semibold text-brand-espresso">Notifications</p>
                  <button onClick={markAllRead} className="text-xs text-brand-orange hover:underline">Mark all read</button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifs.length === 0 && <p className="p-4 text-sm text-slate-400">No notifications</p>}
                  {notifs.map((n) => (
                    <div key={n.id} className={`px-4 py-3 border-b border-brand-line ${!n.read ? "bg-brand-peach/50" : ""}`}>
                      <p className="text-sm font-medium text-slate-800">{n.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="relative">
            <button onClick={() => setUserMenu(!userMenu)} className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-brand-peach transition-colors">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-orange to-amber-500 flex items-center justify-center text-white text-xs font-bold">
                {initials}
              </div>
              <span className="hidden sm:block text-sm font-medium text-brand-espresso">{user.name.split(" ")[0]}</span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>
            {userMenu && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white border border-brand-line shadow-xl z-50 py-1">
                <p className="px-4 py-2 text-xs text-slate-500">{user.email}</p>
                <button onClick={logout} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"><LogOut size={14} /> Sign out</button>
              </div>
            )}
          </div>
          <Link
            href="/leads"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-brand-orange hover:bg-[#EA580C] text-white text-[13px] font-semibold px-3.5 py-2 shadow-[0_4px_12px_-3px_rgba(242,101,34,0.5)] hover:shadow-[0_6px_16px_-4px_rgba(234,88,12,0.55)] transition-all"
          >
            <Plus size={15} /> New Lead
          </Link>
        </header>
        <motion.main
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="flex-1 p-4 sm:p-6 overflow-x-hidden"
        >
          {children}
        </motion.main>
      </div>
    </div>
    </MotionConfig>
  );
}
