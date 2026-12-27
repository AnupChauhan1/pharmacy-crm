"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar,
} from "recharts";
import { motion } from "framer-motion";
import { Card, Badge, Spinner } from "@/components/ui";
import { Stagger, FadeUp, AnimatedNumber } from "@/components/motion";
import { Plus, ArrowUpRight, ArrowRight } from "lucide-react";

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

// Slim sparkline for the revenue KPI — gentle curve, draw-in on mount
function Sparkline({ data }: { data: { revenue: number }[] }) {
  const W = 120, H = 36, P = 3;
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const pts = data.map((d, i) => [
    P + (i / Math.max(1, data.length - 1)) * (W - P * 2),
    H - P - (d.revenue / max) * (H - P * 2),
  ] as const);
  // Catmull-Rom → bezier for a smooth natural curve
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
        <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34D399" stopOpacity={0.18} />
          <stop offset="100%" stopColor="#34D399" stopOpacity={0} />
        </linearGradient>
      </defs>
      <motion.path d={area} fill="url(#revFill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.5 }} />
      <motion.path
        d={d} fill="none" stroke="#34D399" strokeWidth={1.75} strokeLinecap="round"
        initial={{ pathLength: 0 } as any} animate={{ pathLength: 1 } as any}
        transition={{ duration: 1.2, ease: "easeInOut" }}
      />
    </svg>
  );
}

// Calm KPI stat — no icons, no pills; one quiet text indicator
function Stat({ label, children, hint }: { label: string; children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-white/[0.07] rounded-xl px-5 py-4">
      <p className="text-[11px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">{label}</p>
      <div className="mt-1.5 flex items-end justify-between gap-3">
        <p className="text-[26px] leading-8 font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 tabular-nums">{children}</p>
        {hint && <div className="text-right shrink-0">{hint}</div>}
      </div>
    </div>
  );
}

const hintUp = <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-0.5"><ArrowUpRight size={11} />+18.4% vs last month</span>;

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
  const stockAlerts = k.lowStock + k.expiringSoon;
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
            <Link href="/leads" className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 text-[13px] font-medium px-3.5 py-2 transition-colors">
              <Plus size={14} /> New Lead
            </Link>
            {canManage && (
              <Link href="/inventory" className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] dark:border-white/[0.08] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-white/[0.04] text-[13px] font-medium px-3.5 py-2 transition-colors">
                <Plus size={14} /> Add Stock
              </Link>
            )}
          </div>
        </div>
      </FadeUp>

      {/* ===== Row 1: four calm KPI cards ===== */}
      <Stagger className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Monthly Revenue" hint={hintUp}>
          <span className="flex items-center gap-3">
            <span>₹<AnimatedNumber value={revenue} /></span>
            <span className="hidden sm:block w-20 h-9"><Sparkline data={data.salesTrend} /></span>
          </span>
        </Stat>
        <Stat label="Total Leads" hint={<span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">{k.convertedLeads} converted · {k.conversionRate}% rate</span>}>
          <AnimatedNumber value={k.totalLeads} />
        </Stat>
        <Stat label="Pending Follow-ups" hint={<span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">Due today & this week</span>}>
          <AnimatedNumber value={k.pendingFollowUps} />
        </Stat>
        <Stat label="Stock & Expiry Alerts" hint={<span className="text-[11px] font-medium text-zinc-400 dark:text-zinc-500">{k.lowStock} low stock · {k.expiringSoon} expiring</span>}>
          <AnimatedNumber value={stockAlerts} />
        </Stat>
      </Stagger>

      {/* ===== Row 2: trend chart + operations snapshot ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <FadeUp className="lg:col-span-2">
          <Card className="p-5 h-full">
            <div className="flex items-center justify-between mb-1">
              <div>
                <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50">Lead pipeline</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">New leads vs conversions · last 30 days</p>
              </div>
              <div className="flex items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-400" /> Leads</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Converted</span>
              </div>
            </div>
            <div className="h-64 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trend} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gLeads" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#818CF8" stopOpacity={0.16} />
                      <stop offset="100%" stopColor="#818CF8" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gConv" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34D399" stopOpacity={0.16} />
                      <stop offset="100%" stopColor="#34D399" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="0" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: axisTick }} tickFormatter={(d) => d.slice(5)} axisLine={false} tickLine={false} interval={4} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: axisTick }} axisLine={false} tickLine={false} width={32} />
                  <Tooltip contentStyle={tooltipStyle(dark)} labelStyle={{ color: axisTick }} cursor={{ stroke: "#818CF8", strokeOpacity: 0.35, strokeDasharray: "3 3" }} />
                  <Area type="monotone" dataKey="leads" stroke="#818CF8" strokeWidth={1.75} fill="url(#gLeads)" name="Leads" isAnimationActive animationDuration={1100} animationEasing="ease-out" dot={false} activeDot={{ r: 3.5, strokeWidth: 0 }} />
                  <Area type="monotone" dataKey="converted" stroke="#34D399" strokeWidth={1.75} fill="url(#gConv)" name="Converted" isAnimationActive animationDuration={1100} animationEasing="ease-out" dot={false} activeDot={{ r: 3.5, strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </FadeUp>

        {/* Operations snapshot */}
        <FadeUp delay={0.06}>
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
                    className="h-full rounded-full bg-zinc-700 dark:bg-zinc-300"
                    initial={{ width: 0 }} animate={{ width: `${k.trainingPct}%` }}
                    transition={{ duration: 0.9, ease: "easeOut" }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between text-[13px] pt-1 border-t border-[#E4E4E7] dark:border-white/[0.06]">
                <span className="text-zinc-600 dark:text-zinc-400">Licence renewals</span>
                <span className="font-medium text-amber-600 dark:text-amber-400 tabular-nums">{k.licenceRenewals} expiring</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-zinc-600 dark:text-zinc-400">Inventory alerts</span>
                <span className="font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">{stockAlerts} open</span>
              </div>
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-zinc-600 dark:text-zinc-400">Pending follow-ups</span>
                <span className="font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">{k.pendingFollowUps}</span>
              </div>
              {canManage && (
                <Link href="/compliance" className="inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors pt-1">
                  Review licences <ArrowRight size={12} />
                </Link>
              )}
            </div>
          </Card>
        </FadeUp>
      </div>

      {/* ===== Row 3: sources bars + pipeline + activity ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Lead sources — clean horizontal bars */}
        <FadeUp>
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

        {/* Pipeline */}
        <FadeUp delay={0.05}>
          <Card className="p-5 h-full">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50">Pipeline</h3>
              <Link href="/leads" className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">View all →</Link>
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
        <FadeUp delay={0.1}>
          <Card className="p-5 h-full">
            <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50 mb-3">Recent activity</h3>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {data.activity.slice(0, 12).map((a: any) => (
                <div key={a.id} className="flex items-start gap-2.5 text-[13px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-500 mt-1.5 shrink-0" />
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

      {/* ===== Campaign performance (managers+) ===== */}
      {canManage && (
        <FadeUp>
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-[15px] text-zinc-900 dark:text-zinc-50">Campaigns</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Ad spend vs lead conversion by channel</p>
              </div>
              <Link href="/marketing" className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">Marketing →</Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {data.campaigns.map((c: any) => (
                <div key={c.name} className="rounded-lg border border-[#E4E4E7] dark:border-white/[0.06] bg-zinc-50/60 dark:bg-white/[0.02] px-4 py-3">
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
