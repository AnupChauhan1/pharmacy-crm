"use client";

import { useEffect, useState, ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";
import {
  LayoutDashboard, Users, Target, Megaphone, Pill, Building2, Boxes,
  ShieldCheck, GraduationCap, Landmark, BarChart3, Settings, Sun, Moon,
  Bell, LogOut, Menu, X, ChevronDown, Stethoscope,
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

const RANK = { EMPLOYEE: 0, MANAGER: 1, OWNER: 2 };

// Per-item glass tint used on hover (light mode; dark uses translucent equivalents)
const ITEM_TINT: Record<string, { hover: string; dot: string; activeDot: string }> = {
  "/dashboard":   { hover: "hover:bg-indigo-500/10 hover:text-indigo-700 hover:border-indigo-300/40 dark:hover:bg-indigo-400/10 dark:hover:text-indigo-300 dark:hover:border-indigo-400/20", dot: "bg-indigo-500", activeDot: "bg-indigo-500" },
  "/leads":       { hover: "hover:bg-emerald-500/10 hover:text-emerald-700 hover:border-emerald-300/40 dark:hover:bg-emerald-400/10 dark:hover:text-emerald-300 dark:hover:border-emerald-400/20", dot: "bg-emerald-500", activeDot: "bg-emerald-500" },
  "/customers":   { hover: "hover:bg-cyan-500/10 hover:text-cyan-700 hover:border-cyan-300/40 dark:hover:bg-cyan-400/10 dark:hover:text-cyan-300 dark:hover:border-cyan-400/20", dot: "bg-cyan-500", activeDot: "bg-cyan-500" },
  "/marketing":   { hover: "hover:bg-pink-500/10 hover:text-pink-700 hover:border-pink-300/40 dark:hover:bg-pink-400/10 dark:hover:text-pink-300 dark:hover:border-pink-400/20", dot: "bg-pink-500", activeDot: "bg-pink-500" },
  "/products":    { hover: "hover:bg-violet-500/10 hover:text-violet-700 hover:border-violet-300/40 dark:hover:bg-violet-400/10 dark:hover:text-violet-300 dark:hover:border-violet-400/20", dot: "bg-violet-500", activeDot: "bg-violet-500" },
  "/brands":      { hover: "hover:bg-blue-500/10 hover:text-blue-700 hover:border-blue-300/40 dark:hover:bg-blue-400/10 dark:hover:text-blue-300 dark:hover:border-blue-400/20", dot: "bg-blue-500", activeDot: "bg-blue-500" },
  "/inventory":   { hover: "hover:bg-amber-500/10 hover:text-amber-700 hover:border-amber-300/40 dark:hover:bg-amber-400/10 dark:hover:text-amber-300 dark:hover:border-amber-400/20", dot: "bg-amber-500", activeDot: "bg-amber-500" },
  "/compliance":  { hover: "hover:bg-orange-500/10 hover:text-orange-700 hover:border-orange-300/40 dark:hover:bg-orange-400/10 dark:hover:text-orange-300 dark:hover:border-orange-400/20", dot: "bg-orange-500", activeDot: "bg-orange-500" },
  "/training":    { hover: "hover:bg-purple-500/10 hover:text-purple-700 hover:border-purple-300/40 dark:hover:bg-purple-400/10 dark:hover:text-purple-300 dark:hover:border-purple-400/20", dot: "bg-purple-500", activeDot: "bg-purple-500" },
  "/government":  { hover: "hover:bg-rose-500/10 hover:text-rose-700 hover:border-rose-300/40 dark:hover:bg-rose-400/10 dark:hover:text-rose-300 dark:hover:border-rose-400/20", dot: "bg-rose-500", activeDot: "bg-rose-500" },
  "/reports":     { hover: "hover:bg-teal-500/10 hover:text-teal-700 hover:border-teal-300/40 dark:hover:bg-teal-400/10 dark:hover:text-teal-300 dark:hover:border-teal-400/20", dot: "bg-teal-500", activeDot: "bg-teal-500" },
  "/settings":    { hover: "hover:bg-slate-500/10 hover:text-slate-700 hover:border-slate-300/40 dark:hover:bg-slate-400/10 dark:hover:text-slate-200 dark:hover:border-slate-400/20", dot: "bg-slate-500", activeDot: "bg-slate-500" },
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const [userMenu, setUserMenu] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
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

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }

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
    return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-600 border-t-transparent" /></div>;
  }
  if (!user) return null;

  const visibleNav = NAV.filter((n) => RANK[user.role] >= RANK[n.minRole]);
  const current = visibleNav.find((n) => pathname.startsWith(n.href)) || visibleNav[0];

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 flex flex-col bg-white/75 dark:bg-[#101012]/80 backdrop-blur-xl border-r border-slate-200/50 dark:border-white/[0.06] shadow-[0_1px_3px_rgba(0,0,0,0.04)] transform transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-slate-200/50 dark:border-white/[0.06]">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-[0_4px_12px_-2px_rgba(99,102,241,0.5)]"><Stethoscope size={16} /></div>
          <div>
            <p className="font-bold text-slate-900 dark:text-white leading-tight">PharmaCRM</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest">Business Suite</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {visibleNav.map((item) => {
            const active = pathname.startsWith(item.href);
            const tint = ITEM_TINT[item.href] || ITEM_TINT["/settings"];
            return (
              <Link
                key={item.href} href={item.href} onClick={() => setSidebarOpen(false)}
                className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium border border-transparent transition-all duration-200 ${
                  active
                    ? "bg-indigo-600/10 dark:bg-indigo-400/10 text-indigo-700 dark:text-indigo-300 border-indigo-400/20 dark:border-indigo-400/20 shadow-sm font-semibold"
                    : `text-zinc-600 dark:text-zinc-400 ${tint.hover} hover:shadow-sm hover:-translate-x-0.5`
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeNavPill"
                    className="absolute inset-0 rounded-xl bg-indigo-600/10 dark:bg-indigo-400/10 border border-indigo-400/20 dark:border-indigo-400/20"
                    transition={{ duration: 0.22, ease: "easeOut" }}
                  />
                )}
                {active && (
                  <motion.span
                    layoutId="activeNavDot"
                    className={`absolute left-1 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${tint.activeDot}`}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                  />
                )}
                <item.icon size={16} className="relative shrink-0" />
                <span className="relative">{item.label}</span>
                {!active && (
                  <span className={`relative ml-auto w-1.5 h-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-200 ${tint.dot}`} />
                )}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-200/50 dark:border-white/[0.06]">
          <div className="rounded-xl bg-white/60 dark:bg-white/[0.04] backdrop-blur-md border border-white/70 dark:border-white/[0.07] p-3 flex items-center gap-3 shadow-[0_4px_16px_-8px_rgba(0,0,0,0.1)]">
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-sm font-bold shadow-[0_4px_10px_-2px_rgba(99,102,241,0.4)]">
                {user.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-[#101012]" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user.role === "OWNER" ? "Super Admin" : user.role === "MANAGER" ? "Manager" : "Staff"}</p>
            </div>
            <button onClick={logout} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-500 dark:text-slate-400 transition-colors" title="Logout"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 flex items-center gap-3 px-4 sm:px-6 border-b border-slate-200/50 dark:border-white/[0.06] bg-white/70 dark:bg-[#0C0C0E]/70 backdrop-blur-xl sticky top-0 z-20">
          <button className="lg:hidden p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
          <div className="flex items-center gap-2 min-w-0">
            <nav className="hidden sm:flex items-center gap-1.5 text-sm text-slate-400">
              <span>Workspace</span>
              <span className="text-slate-300 dark:text-slate-600">/</span>
              <span className="text-slate-600 dark:text-slate-300 font-medium truncate">{current?.label}</span>
            </nav>
            <h1 className="sm:hidden text-lg font-semibold text-slate-900 dark:text-white truncate">{current?.label}</h1>
            <span className="hidden md:inline-flex items-center rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-2.5 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
            </span>
          </div>
          <div className="flex-1" />
          {/* Notifications */}
          <div className="relative">
            <button onClick={() => setNotifOpen(!notifOpen)} className="relative p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300">
              <Bell size={19} />
              {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl bg-white dark:bg-darkcard border border-slate-200 dark:border-slate-800 shadow-xl z-50">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <p className="text-sm font-semibold">Notifications</p>
                  <button onClick={markAllRead} className="text-xs text-indigo-600 hover:underline">Mark all read</button>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifs.length === 0 && <p className="p-4 text-sm text-slate-400">No notifications</p>}
                  {notifs.map((n) => (
                    <div key={n.id} className={`px-4 py-3 border-b border-slate-100 dark:border-slate-800 ${!n.read ? "bg-indigo-50/50 dark:bg-indigo-950/20" : ""}`}>
                      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{n.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300">
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <div className="relative">
            <button onClick={() => setUserMenu(!userMenu)} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                {user.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
              </div>
              <span className="hidden sm:block text-sm font-medium text-slate-700 dark:text-slate-200">{user.name.split(" ")[0]}</span>
              <ChevronDown size={14} className="text-slate-400" />
            </button>
            {userMenu && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white dark:bg-darkcard border border-slate-200 dark:border-slate-800 shadow-xl z-50 py-1">
                <p className="px-4 py-2 text-xs text-slate-500">{user.email}</p>
                <button onClick={logout} className="w-full flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"><LogOut size={14} /> Sign out</button>
              </div>
            )}
          </div>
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
