"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar,
} from "recharts";
import { motion } from "framer-motion";
import { Card, Badge, Spinner } from "@/components/ui";
import { Stagger, FadeUp, MotionStatCard, AnimatedNumber, fadeUp } from "@/components/motion";
import {
  Users, UserCheck, Bell, AlertTriangle, CalendarClock, GraduationCap,
  FileWarning, Plus, Phone, ArrowRight, TrendingUp,
} from "lucide-react";

const SOURCE_COLORS: Record<string, string> = {
  FACEBOOK: "#6366f1", INSTAGRAM: "#ec4899", GOOGLE_ADS: "#f59e0b", WEBSITE: "#10b981", MANUAL: "#8b5cf6",
};
const SOURCE_LABELS: Record<string, string> = {
  FACEBOOK: "Facebook", INSTAGRAM: "Instagram", GOOGLE_ADS: "Google Ads", WEBSITE: "Website", MANUAL: "Manual",
};
const STAGE_COLORS: Record<string, string> = {
  NEW: "#94a3b8", ASSIGNED: "#3b82f6", CONTACTED: "#8b5cf6", FOLLOW_UP: "#f59e0b", NEGOTIATION: "#f97316", CONVERTED: "#10b981",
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
    backgroundColor: dark ? "#0F172A" : "#FFFFFF",
    border: `1px solid ${dark ? "rgba(51,65,85,0.8)" : "#E2E8F0"}`,
    borderRadius: 12,
    boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
    fontSize: 12,
    color: dark ? "#E2E8F0" : "#1E293B",
  };
}

// Smooth SVG sparkline with path draw-in animation
function Sparkline({ data, className = "" }: { data: { revenue: number }[]; className?: string }) {
  const W = 96, H = 56, P = 4;
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const pts = data.map((d, i) => [
    P + (i / Math.max(1, data.length - 1)) * (W - P * 2),
    H - P - (d.revenue / max) * (H - P * 2),
  ] as const);
  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${path} L${pts[pts.length - 1][0].toFixed(1)},${H} L${pts[0][0].toFixed(1)},${H} Z`;
  const gid = "sparkFill";
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#10B981" stopOpacity={0.3} />
          <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
        </linearGradient>
      </defs>
      <motion.path d={area} fill={`url(#${gid})`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.6 }} />
      <motion.path
        d={path} fill="none" stroke="#10B981" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 } as any} animate={{ pathLength: 1 } as any} transition={{ duration: 1.4, ease: "easeInOut" }}
      />
    </svg>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [role, setRole] = useState<string>("");
  const dark = useDark();
  const gridStroke = dark ? "#1E293B" : "#E2E8F0";

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setRole(d.user?.role || ""));
    fetch("/api/dashboard").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <div className="flex justify-center py-20"><Spinner /></div>;
  const k = data.kpis;
  const canManage = role === "OWNER" || role === "MANAGER";
  const totalLeads = data.sources.reduce((s: number, x: any) => s + x.count, 0);
  const revenue = Math.round(k.totalRevenue);

  return (
    <div className="space-y-5">
      {/* ===== Row 1: six sleek KPI cards (staggered entrance) ===== */}
      <Stagger className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <MotionStatCard title="Total Leads" value={k.totalLeads} sub={`${k.conversionRate}% conversion`} trend="On track" icon={<Users size={15} />} iconClass="bg-indigo-500/10 text-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-400" />
        <MotionStatCard title="Converted" value={k.convertedLeads} sub="Customers created" trend="+12%" icon={<UserCheck size={15} />} iconClass="bg-emerald-500/10 text-emerald-500 dark:bg-emerald-500/15 dark:text-emerald-400" />
        <MotionStatCard title="Pending Follow-ups" value={k.pendingFollowUps} sub="Due reminders" trend={k.pendingFollowUps > 5 ? "Needs action" : "On track"} icon={<Bell size={15} />} iconClass="bg-amber-500/10 text-amber-500 dark:bg-amber-500/15 dark:text-amber-400" />
        <MotionStatCard title="Low Stock" value={k.lowStock} sub="Below reorder" trend={k.lowStock > 0 ? "Needs action" : "On track"} icon={<AlertTriangle size={15} />} iconClass="bg-rose-500/10 text-rose-500 dark:bg-rose-500/15 dark:text-rose-400" />
        <MotionStatCard title="Expiry (90d)" value={k.expiringSoon} sub="Batches expiring" trend={k.expiringSoon > 0 ? "Needs action" : "On track"} icon={<CalendarClock size={15} />} iconClass="bg-red-500/10 text-red-500 dark:bg-red-500/15 dark:text-red-400" />
        <MotionStatCard title="Training Done" value={k.trainingPct} suffix="%" sub="Completion rate" trend="On track" icon={<GraduationCap size={15} />} iconClass="bg-violet-500/10 text-violet-500 dark:bg-violet-500/15 dark:text-violet-400" />
      </Stagger>

      {/* ===== Row 2: bento row ===== */}
      <Stagger className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Revenue */}
        <motion.div variants={fadeUp} whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 400, damping: 25 }}>
          <Card className="p-4 h-full flex items-center gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Revenue — 30d</p>
              <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums mt-1">
                ₹<AnimatedNumber value={revenue} />
              </p>
              <span className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                <TrendingUp size={11} /> +18.4%
              </span>
            </div>
            <div className="w-24 h-14 shrink-0">
              <Sparkline data={data.salesTrend} className="w-full h-full" />
            </div>
          </Card>
        </motion.div>

        {/* Licence renewals */}
        <motion.div variants={fadeUp} whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 400, damping: 25 }}>
          <Card className="p-4 h-full flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 text-amber-500 dark:bg-amber-500/15 dark:text-amber-400 flex items-center justify-center shrink-0">
              <FileWarning size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Licence Renewals</p>
              <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums mt-1">
                <AnimatedNumber value={k.licenceRenewals} /> <span className="text-sm font-medium text-slate-500">Expiring</span>
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">Within 180 days</span>
                {canManage && <Link href="/compliance" className="text-[11px] text-indigo-500 hover:underline">View SOP →</Link>}
              </div>
            </div>
          </Card>
        </motion.div>

        {/* Quick actions */}
        <motion.div variants={fadeUp} whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 400, damping: 25 }}>
          <Card className="p-4 h-full">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">Quick Actions</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/leads" className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs font-medium px-3 py-2 transition-all"><Plus size={13} /> New Lead</Link>
              <Link href="/leads" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 text-xs font-medium px-3 py-2 transition-all"><Phone size={13} /> Follow-up</Link>
              {canManage && <Link href="/inventory" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-95 text-xs font-medium px-3 py-2 transition-all"><Plus size={13} /> Add Stock</Link>}
            </div>
          </Card>
        </motion.div>
      </Stagger>

      {/* ===== Row 3: trend chart + sources donut ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <FadeUp className="lg:col-span-2">
          <Card className="p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Lead Conversion Trend</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Last 30 days · leads vs conversions</p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" /> Total Leads</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Converted</span>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.trend} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gLeads" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366F1" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#6366F1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gConv" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="0" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: dark ? "#64748B" : "#94A3B8" }} tickFormatter={(d) => d.slice(5)} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: dark ? "#64748B" : "#94A3B8" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={tooltipStyle(dark)} labelStyle={{ color: dark ? "#94A3B8" : "#64748B" }} cursor={{ stroke: "#6366F1", strokeDasharray: "4 4", strokeOpacity: 0.4 }} />
                  <Area type="monotone" dataKey="leads" stroke="#6366F1" strokeWidth={2} fill="url(#gLeads)" name="Total Leads" isAnimationActive animationDuration={1400} animationEasing="ease-out" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                  <Area type="monotone" dataKey="converted" stroke="#10B981" strokeWidth={2} fill="url(#gConv)" name="Converted" isAnimationActive animationDuration={1400} animationEasing="ease-out" dot={false} activeDot={{ r: 4, strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </FadeUp>

        {/* Sources donut */}
        <FadeUp delay={0.08}>
          <Card className="p-5 h-full">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">Lead Sources</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">Distribution across channels</p>
            <div className="flex items-center gap-2">
              <div className="relative w-36 h-36 shrink-0 mx-auto">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.sources} dataKey="count" nameKey="source"
                      innerRadius={44} outerRadius={64} paddingAngle={3}
                      cornerRadius={6} strokeWidth={0}
                      isAnimationActive animationDuration={1200}
                    >
                      {data.sources.map((s: any) => <Cell key={s.source} fill={SOURCE_COLORS[s.source] || "#94a3b8"} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle(dark)} formatter={(v: any, n: any) => [v, SOURCE_LABELS[n] || n]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <AnimatedNumber value={totalLeads} className="text-xl font-bold text-slate-900 dark:text-white" />
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">Total Leads</span>
                </div>
              </div>
              <div className="flex-1 space-y-2 min-w-0">
                {data.sources.map((s: any) => (
                  <div key={s.source} className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: SOURCE_COLORS[s.source] || "#94a3b8" }} />
                    <span className="text-slate-600 dark:text-slate-300 truncate flex-1">{SOURCE_LABELS[s.source] || s.source}</span>
                    <span className="text-slate-400 tabular-nums">{s.count} ({totalLeads ? Math.round((s.count / totalLeads) * 100) : 0}%)</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </FadeUp>
      </div>

      {/* ===== Row 4: pipeline + activity ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <FadeUp>
          <Card className="p-5 h-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900 dark:text-white">Pipeline</h3>
              <Link href="/leads" className="text-xs text-indigo-500 hover:underline flex items-center gap-1">View all <ArrowRight size={11} /></Link>
            </div>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.stages} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <CartesianGrid strokeDasharray="0" stroke={gridStroke} horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: dark ? "#64748B" : "#94A3B8" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="stage" width={78} tick={{ fontSize: 10, fill: dark ? "#94A3B8" : "#64748B" }} axisLine={false} tickLine={false} tickFormatter={(v) => STAGES.find((s) => s.id === v)?.label || v} />
                  <Tooltip contentStyle={tooltipStyle(dark)} cursor={{ fill: "rgba(99,102,241,0.06)" }} />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} isAnimationActive animationDuration={1200}>
                    {data.stages.map((s: any) => <Cell key={s.stage} fill={STAGE_COLORS[s.stage] || "#94a3b8"} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </FadeUp>

        <FadeUp delay={0.08} className="lg:col-span-2">
          <Card className="p-5 h-full">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-4">Recent Activity</h3>
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {data.activity.map((a: any) => (
                <div key={a.id} className="flex items-start gap-3 text-sm">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-700 dark:text-slate-300">
                      <span className="font-medium capitalize">{a.action.replace(/_/g, " ").toLowerCase()}</span>
                      {a.detail && <span className="text-slate-500 dark:text-slate-400"> — {a.detail}</span>}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{a.user?.name || "System"} · {new Date(a.createdAt).toLocaleString("en-IN")}</p>
                  </div>
                </div>
              ))}
              {data.activity.length === 0 && <p className="text-sm text-slate-400">No activity yet</p>}
            </div>
          </Card>
        </FadeUp>
      </div>

      {/* ===== Campaign performance ===== */}
      {canManage && (
        <FadeUp>
          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900 dark:text-white">Campaign Performance</h3>
              <Link href="/marketing" className="text-xs text-indigo-500 hover:underline flex items-center gap-1">Marketing <ArrowRight size={11} /></Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {data.campaigns.map((c: any) => (
                <div key={c.name} className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/40 p-3.5 hover:border-slate-300 dark:hover:border-indigo-500/40 transition-all">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">{c.name}</p>
                  <div className="flex items-center justify-between mt-2.5">
                    <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">{c.leads} leads</span>
                    <Badge color={c.conversions > 0 ? "green" : "slate"}>{c.conversions} conv</Badge>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5">Spend ₹{c.spend.toLocaleString("en-IN")} · {c.leads ? ((c.conversions / c.leads) * 100).toFixed(1) : 0}% rate</p>
                </div>
              ))}
            </div>
          </Card>
        </FadeUp>
      )}
    </div>
  );
}
