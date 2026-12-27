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
      <aside className={`fixed lg:static inset-y-0 left-0 z-40 w-64 flex flex-col bg-white dark:bg-[#101012] border-r border-[#E4E4E7] dark:border-white/[0.06] transform transition-transform duration-200 ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}>
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-[#E4E4E7] dark:border-white/[0.06]">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-900"><Stethoscope size={16} /></div>
          <div>
            <p className="font-bold text-slate-900 dark:text-white leading-tight">PharmaCRM</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wide">Business Suite</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {visibleNav.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href} href={item.href} onClick={() => setSidebarOpen(false)}
                className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? "text-zinc-900 dark:text-zinc-100"
                    : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100/70 dark:hover:bg-white/[0.04]"
                }`}
              >
                {active && (
                  <>
                    <motion.span
                      layoutId="activeNavPill"
                      className="absolute inset-0 rounded-lg bg-zinc-100 dark:bg-white/[0.06]"
                      transition={{ duration: 0.22, ease: "easeOut" }}
                    />
                    <motion.span
                      layoutId="activeNavAccent"
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-4 rounded-full bg-zinc-500 dark:bg-zinc-300"
                      transition={{ duration: 0.22, ease: "easeOut" }}
                    />
                  </>
                )}
                <item.icon size={16} className="relative" />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-[#E4E4E7] dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center text-white text-sm font-bold">
              {user.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user.role}</p>
            </div>
            <button onClick={logout} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Logout"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 flex items-center gap-3 px-4 sm:px-6 border-b border-[#E4E4E7] dark:border-white/[0.06] bg-white dark:bg-[#0C0C0E] sticky top-0 z-20">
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
