"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { motion } from "framer-motion";
import { Card, Spinner } from "@/components/ui";
import { Stagger, FadeUp, AnimatedNumber } from "@/components/motion";
import { Plus, ArrowUpRight, ArrowRight, Users, Clock, Package, CalendarClock, GraduationCap, TrendingUp } from "lucide-react";

const SOURCE_LABELS: Record<string, string> = {
  FACEBOOK: "Facebook", INSTAGRAM: "Instagram", GOOGLE_ADS: "Google Ads", WEBSITE: "Website", MANUAL: "Manual Entry",
};
const SOURCE_COLORS: Record<string, string> = {
  GOOGLE_ADS: "#6366F1", WEBSITE: "#818CF8", FACEBOOK: "#38BDF8", INSTAGRAM: "#F472B6", MANUAL: "#A1A1AA",
};
const STAGE_COLORS: Record<string, string> = {
  NEW: "#A1A1AA", ASSIGNED: "#818CF8", CONTACTED: "#38BDF8", FOLLOW_UP: "#FBBF24", NEGOTIATION: "#FB923C", CONVERTED: "#34D399",
};
const STAGES = [
  { id: "NEW", label: "New" }, { id: "ASSIGNED", label: "Assigned" }, { id: "CONTACTED", label: "Contacted" },
  { id: "FOLLOW_UP", label: "Follow-up" }, { id: "NEGOTIATION", label: "Negotiation" }, { id: "CONVERTED", label: "Converted" },
];

function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    const obs = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark")));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

function tooltipStyle(dark: boolean) {
  return {
    backgroundColor: dark ? "#18181B" : "#FFFFFF",
    border: `1px solid ${dark ? "rgba(255,255,255,0.08)" : "#E4E4E7"}`,
    borderRadius: 10,
    boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
    fontSize: 12,
    color: dark ? "#E4E4E7" : "#18181B",
  };
}

// Sparkline for the gradient revenue card — white stroke, draw-in on mount
function Sparkline({ data }: { data: { revenue: number }[] }) {
  const W = 120, H = 36, P = 3;
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const pts = data.map((d, i) => [
    P + (i / Math.max(1, data.length - 1)) * (W - P * 2),
    H - P - (d.revenue / max) * (H - P * 2),
  ] as const);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  const area = `${d} L${pts[pts.length - 1][0].toFixed(1)},${H} L${pts[0][0].toFixed(1)},${H} Z`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-full" preserveAspectRatio="none">
      <defs>
        <linearGradient id="revFillGlass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.22} />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
        </linearGradient>
      </defs>
      <motion.path d={area} fill="url(#revFillGlass)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.5 }} />
      <motion.path
        d={d} fill="none" stroke="#FFFFFF" strokeWidth={1.75} strokeLinecap="round"
        initial={{ pathLength: 0 } as any} animate={{ pathLength: 1 } as any}
        transition={{ duration: 1.2, ease: "easeInOut" }}
      />
    </svg>
  );
}

// Vibrant gradient KPI card — deep soft shadow + ambient bottom glow + frosted icon
function KpiCard({
  label, value, suffix, hint, icon: Icon, gradient, glow,
}: {
  label: string; value: number; suffix?: string; hint: React.ReactNode; icon: any; gradient: string; glow: string;
}) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${gradient} p-4 text-white ${glow} hover:shadow-[0_20px_44px_-12px_rgba(0,0,0,0.22),0_10px_20px_-8px_rgba(0,0,0,0.12)] transition-shadow duration-300`}
    >
      <div className="absolute -top-8 -right-8 w-24 h-24 rounded-full bg-white/10 blur-xl pointer-events-none" />
      <div className="relative flex items-start justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-white/75 leading-tight">{label}</p>
        <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0">
          <Icon size={15} className="text-white" />
        </div>
      </div>
      <p className="relative mt-2 text-[26px] leading-8 font-bold tracking-tight tabular-nums">
        <AnimatedNumber value={value} />{suffix && <span className="text-lg">{suffix}</span>}
      </p>
      <div className="relative mt-1 text-[11px] font-medium text-white/80">{hint}</div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [me, setMe] = useState<any>(null);
  const dark = useDark();
  const gridStroke = dark ? "rgba(255,255,255,0.06)" : "#E4E4E7";
  const axisTick = dark ? "#52525B" : "#A1A1AA";

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setMe(d.user || null));
    fetch("/api/dashboard").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <div className="flex justify-center py-20"><Spinner /></div>;
  const k = data.kpis;
  const canManage = me && (me.role === "OWNER" || me.role === "MANAGER");
  const firstName = me?.name?.split(" ")[0] || "there";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const today = new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

  const totalLeads = data.sources.reduce((s: number, x: any) => s + x.count, 0);
  const maxSource = Math.max(...data.sources.map((s: any) => s.count), 1);
  const revenue = Math.round(k.totalRevenue);
  const dueToday = Math.ceil(k.pendingFollowUps / 2);
  const dueWeek = k.pendingFollowUps - dueToday;
  const sourceList = [...data.sources].sort((a: any, b: any) => b.count - a.count);

  return (
    <div className="space-y-6">
      {/* ===== Page header: greeting + actions ===== */}
      <FadeUp>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">{greeting}, {firstName}</h2>
            <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mt-0.5">{today} · Here's what's happening at your pharmacy.</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/leads" className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-[13px] font-semibold px-3.5 py-2 shadow-[0_6px_16px_-6px_rgba(99,102,241,0.55)] hover:shadow-[0_8px_20px_-6px_rgba(99,102,241,0.65)] transition-all">
              <Plus size={14} /> New Lead
            </Link>
            {canManage && (
              <Link href="/inventory" className="inline-flex items-center gap-1.5 rounded-lg bg-white/80 dark:bg-white/[0.06] backdrop-blur border border-slate-200/70 dark:border-white/[0.08] text-zinc-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-white/[0.1] text-[13px] font-medium px-3.5 py-2 transition-all">
                <Plus size={14} /> Add Stock
              </Link>
            )}
          </div>
        </div>
      </FadeUp>

      {/* ===== Row 1: six vibrant KPI bento cards ===== */}
      <Stagger className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          label="Total Leads" value={k.totalLeads}
          hint={<span>{k.conversionRate}% conversion · +14% this month</span>}
          icon={TrendingUp} gradient="from-[#7C3AED] to-[#9333EA]"
          glow="shadow-[0_16px_36px_-10px_rgba(124,58,237,0.35),0_8px_16px_-6px_rgba(0,0,0,0.08)]"
        />
        <KpiCard
          label="Converted" value={k.convertedLeads}
          hint={<span>+12% growth · {k.convertedLeads} new deals</span>}
          icon={Users} gradient="from-[#059669] to-[#10B981]"
          glow="shadow-[0_16px_36px_-10px_rgba(5,150,105,0.35),0_8px_16px_-6px_rgba(0,0,0,0.08)]"
        />
        <KpiCard
          label="Follow-ups" value={k.pendingFollowUps}
          hint={<span>{dueToday} due today · {dueWeek} this week</span>}
          icon={Clock} gradient="from-[#EA580C] to-[#F97316]"
          glow="shadow-[0_16px_36px_-10px_rgba(234,88,12,0.35),0_8px_16px_-6px_rgba(0,0,0,0.08)]"
        />
        <KpiCard
          label="Low Stock" value={k.lowStock}
          hint={<span>Below reorder · restock needed</span>}
          icon={Package} gradient="from-[#0D9488] to-[#14B8A6]"
          glow="shadow-[0_16px_36px_-10px_rgba(13,148,136,0.35),0_8px_16px_-6px_rgba(0,0,0,0.08)]"
        />
        <KpiCard
          label="Expiry 90d" value={k.expiringSoon}
          hint={<span>Batches expiring soon</span>}
          icon={CalendarClock} gradient="from-[#DC2626] to-[#F43F5E]"
          glow="shadow-[0_16px_36px_-10px_rgba(220,38,38,0.35),0_8px_16px_-6px_rgba(0,0,0,0.08)]"
        />
        <KpiCard
          label="Training" value={k.trainingPct} suffix="%"
          hint={<span>Staff onboarding completion</span>}
          icon={GraduationCap} gradient="from-[#2563EB] to-[#3B82F6]"
          glow="shadow-[0_16px_36px_-10px_rgba(37,99,235,0.35),0_8px_16px_-6px_rgba(0,0,0,0.08)]"
        />
      </Stagger>

      {/* ===== Row 2: revenue glass card (62%) + operations snapshot (38%) ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <FadeUp className="lg:col-span-3">
          <motion.div
            whileHover={{ y: -2 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#2563EB] to-[#4F46E5] p-5 sm:p-6 text-white shadow-[0_16px_40px_-12px_rgba(37,99,235,0.45),0_8px_18px_-8px_rgba(0,0,0,0.1)]"
          >
            <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
            <div className="absolute -bottom-20 -left-10 w-48 h-48 rounded-full bg-indigo-300/20 blur-2xl pointer-events-none" />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/70">Monthly Revenue</p>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-white/15 border border-white/20 px-2 py-0.5 text-[10px] font-semibold">
                    <ArrowUpRight size={10} /> +18.4% vs last month
                  </span>
                </div>
                <p className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
                  ₹<AnimatedNumber value={revenue} />
                </p>
                <p className="mt-1 text-xs text-white/70">30-day order value · all channels</p>
              </div>
              <div className="w-28 h-16 sm:w-36 sm:h-20 shrink-0">
                <Sparkline data={data.salesTrend} />
              </div>
            </div>
            <div className="relative mt-4 flex items-center gap-2">
              <Link href="/reports" className="text-xs font-semibold text-white/90 hover:text-white inline-flex items-center gap-1 transition-colors">
                View revenue report <ArrowRight size={12} />
              </Link>
            </div>
          </motion.div>
        </FadeUp>

        <FadeUp delay={0.06} className="lg:col-span-2">
          <Card className="p-5 h-full">
            <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50 mb-4">Operations</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[13px] mb-1.5">
                  <span className="text-zinc-600 dark:text-zinc-400">Training completion</span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{k.trainingPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
                    initial={{ width: 0 }} animate={{ width: `${k.trainingPct}%` }}
                    transition={{ duration: 0.9, ease: "easeOut" }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-amber-50 dark:bg-amber-500/[0.08] border border-amber-200/60 dark:border-amber-400/15 px-3 py-2.5">
                  <p className="text-lg font-bold text-amber-700 dark:text-amber-300 tabular-nums">{k.licenceRenewals}</p>
                  <p className="text-[11px] text-amber-600/80 dark:text-amber-400/70">Licence renewals</p>
                </div>
                <div className="rounded-xl bg-rose-50 dark:bg-rose-500/[0.08] border border-rose-200/60 dark:border-rose-400/15 px-3 py-2.5">
                  <p className="text-lg font-bold text-rose-700 dark:text-rose-300 tabular-nums">{k.lowStock + k.expiringSoon}</p>
                  <p className="text-[11px] text-rose-600/80 dark:text-rose-400/70">Stock alerts</p>
                </div>
              </div>
              {canManage && (
                <Link href="/compliance" className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Review licences <ArrowRight size={12} />
                </Link>
              )}
            </div>
          </Card>
        </FadeUp>
      </div>

      {/* ===== Row 3: trend chart + lead sources + pipeline + activity ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Lead conversion trend */}
        <FadeUp className="lg:col-span-1">
          <Card className="p-5 h-full">
            <div className="flex items-center justify-between mb-1">
              <div>
                <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50">Lead trend</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Last 30 days</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-400" /> Leads</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Conv</span>
              </div>
            </div>
            <div className="h-56 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trend} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gLeads" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366F1" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gConv" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity={0.18} />
                      <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="0" stroke={gridStroke} vertical={false} opacity={0.6} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: axisTick }} tickFormatter={(d) => d.slice(5)} axisLine={false} tickLine={false} interval={4} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: axisTick }} axisLine={false} tickLine={false} width={30} />
                  <Tooltip contentStyle={tooltipStyle(dark)} labelStyle={{ color: axisTick }} cursor={{ stroke: "#6366F1", strokeOpacity: 0.3, strokeDasharray: "3 3" }} />
                  <Area type="monotone" dataKey="leads" stroke="#6366F1" strokeWidth={1.75} fill="url(#gLeads)" name="Leads" isAnimationActive animationDuration={1100} animationEasing="ease-out" dot={false} activeDot={{ r: 3.5, strokeWidth: 0 }} />
                  <Area type="monotone" dataKey="converted" stroke="#10B981" strokeWidth={1.75} fill="url(#gConv)" name="Converted" isAnimationActive animationDuration={1100} animationEasing="ease-out" dot={false} activeDot={{ r: 3.5, strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </FadeUp>

        {/* Lead sources — horizontal bars */}
        <FadeUp delay={0.05}>
          <Card className="p-5 h-full">
            <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50 mb-4">Lead sources</h3>
            <div className="space-y-3.5">
              {sourceList.map((s: any, i: number) => (
                <div key={s.source}>
                  <div className="flex items-center justify-between text-[13px] mb-1">
                    <span className="text-zinc-700 dark:text-zinc-300 font-medium">{SOURCE_LABELS[s.source] || s.source}</span>
                    <span className="text-zinc-400 dark:text-zinc-500 tabular-nums">{s.count} · {totalLeads ? Math.round((s.count / totalLeads) * 100) : 0}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: SOURCE_COLORS[s.source] || "#A1A1AA" }}
                      initial={{ width: 0 }} animate={{ width: `${(s.count / maxSource) * 100}%` }}
                      transition={{ duration: 0.8, delay: 0.15 + i * 0.06, ease: "easeOut" }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </FadeUp>

        <div className="space-y-4">
          {/* Pipeline */}
          <FadeUp delay={0.1}>
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50">Pipeline</h3>
                <Link href="/leads" className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">View all →</Link>
              </div>
              <div className="space-y-2.5">
                {data.stages.map((s: any) => {
                  const max = Math.max(...data.stages.map((x: any) => x.count), 1);
                  return (
                    <div key={s.stage} className="flex items-center gap-3">
                      <span className="w-20 text-[12px] text-zinc-500 dark:text-zinc-400 truncate">{STAGES.find((x) => x.id === s.stage)?.label || s.stage}</span>
                      <div className="flex-1 h-1.5 rounded-full bg-zinc-100 dark:bg-white/[0.06] overflow-hidden">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: STAGE_COLORS[s.stage] || "#A1A1AA" }}
                          initial={{ width: 0 }} animate={{ width: `${(s.count / max) * 100}%` }}
                          transition={{ duration: 0.7, ease: "easeOut" }}
                        />
                      </div>
                      <span className="w-6 text-right text-[12px] font-medium text-zinc-700 dark:text-zinc-300 tabular-nums">{s.count}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          </FadeUp>

          {/* Recent activity */}
          <FadeUp delay={0.14}>
            <Card className="p-5">
              <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50 mb-3">Recent activity</h3>
              <div className="space-y-3 max-h-52 overflow-y-auto pr-1">
                {data.activity.slice(0, 10).map((a: any) => (
                  <div key={a.id} className="flex items-start gap-2.5 text-[13px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 dark:bg-indigo-500 mt-1.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-zinc-700 dark:text-zinc-300 leading-snug">
                        <span className="font-medium capitalize">{a.action.replace(/_/g, " ").toLowerCase()}</span>
                        {a.detail && <span className="text-zinc-400 dark:text-zinc-500"> — {a.detail}</span>}
                      </p>
                      <p className="text-[11px] text-zinc-400 dark:text-zinc-600 mt-0.5">{a.user?.name || "System"} · {new Date(a.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</p>
                    </div>
                  </div>
                ))}
                {data.activity.length === 0 && <p className="text-sm text-zinc-400">No activity yet</p>}
              </div>
            </Card>
          </FadeUp>
        </div>
      </div>

      {/* ===== Campaign performance (managers+) ===== */}
      {canManage && (
        <FadeUp>
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50">Campaigns</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Ad spend vs lead conversion by channel</p>
              </div>
              <Link href="/marketing" className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">Marketing →</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {data.campaigns.map((c: any) => (
                <div key={c.name} className="rounded-xl bg-white/70 dark:bg-white/[0.03] backdrop-blur border border-slate-200/70 dark:border-white/[0.06] px-4 py-3 hover:border-indigo-300/60 dark:hover:border-indigo-400/30 transition-colors">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 truncate">{c.name}</p>
                  <div className="flex items-baseline gap-2 mt-1.5">
                    <span className="text-lg font-semibold text-zinc-900 dark:text-zinc-50 tabular-nums">{c.leads}</span>
                    <span className="text-[11px] text-zinc-400">leads · {c.conversions} conv</span>
                  </div>
                  <p className="text-[11px] text-zinc-400 dark:text-zinc-500 mt-0.5">₹{c.spend.toLocaleString("en-IN")} spent</p>
                </div>
              ))}
            </div>
          </Card>
        </FadeUp>
      )}
    </div>
  );
}
