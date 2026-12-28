"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ComposedChart, Bar, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { motion } from "framer-motion";
import { Card, Spinner } from "@/components/ui";
import { Stagger, FadeUp, AnimatedNumber } from "@/components/motion";
import { Check, ChevronRight, Users } from "lucide-react";

const SOURCE_LABELS: Record<string, string> = {
  FACEBOOK: "Facebook", INSTAGRAM: "Instagram", GOOGLE_ADS: "Google Ads", WEBSITE: "Website", MANUAL: "Manual",
};
const STAGE_META: Record<string, { label: string; cls: string }> = {
  NEW:         { label: "New",         cls: "bg-slate-100 text-slate-600 border-slate-200" },
  ASSIGNED:    { label: "Assigned",    cls: "bg-sky-50 text-sky-700 border-sky-200" },
  CONTACTED:   { label: "Contacted",   cls: "bg-brand-peach text-brand-orange border-orange-200" },
  FOLLOW_UP:   { label: "Follow-up",   cls: "bg-orange-100 text-orange-700 border-orange-200" },
  NEGOTIATION: { label: "Negotiation", cls: "bg-amber-100 text-amber-700 border-amber-200" },
  CONVERTED:   { label: "Converted",   cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
};
const FILTERS = [
  { id: "", label: "All Leads" },
  { id: "NEW", label: "New" },
  { id: "CONTACTED", label: "Contacted" },
  { id: "FOLLOW_UP", label: "Follow-up" },
  { id: "CONVERTED", label: "Converted" },
];

function timeAgo(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 60) return `${Math.max(1, m)}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function tooltipStyle() {
  return {
    backgroundColor: "#FFFFFF",
    border: "1px solid #ECE7E1",
    borderRadius: 12,
    boxShadow: "0 8px 24px rgba(30,25,22,0.10)",
    fontSize: 12,
    color: "#1E1916",
  };
}

// Circular progress ring for the espresso checklist card
function ProgressRing({ pct }: { pct: number }) {
  const r = 15.5, c = 2 * Math.PI * r;
  return (
    <div className="relative w-14 h-14">
      <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
        <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.5" />
        <motion.circle
          cx="18" cy="18" r={r} fill="none" stroke="#F26522" strokeWidth="3.5" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c - (c * pct) / 100 }}
          transition={{ duration: 1, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[11px] font-bold text-white tabular-nums leading-none">{pct}%</span>
      </div>
    </div>
  );
}

// White KPI card (non-featured)
function WhiteStat({ label, value, suffix, children, hint }: { label: string; value: number; suffix?: string; children?: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ type: "spring", stiffness: 400, damping: 24 }}
      className="bg-white rounded-2xl border border-brand-line shadow-[0_2px_12px_rgba(30,25,22,0.04)] px-5 py-4">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1.5 text-[26px] leading-8 font-bold tracking-tight text-brand-espresso tabular-nums">
        {children ?? <AnimatedNumber value={value} />}{suffix && <span className="text-lg">{suffix}</span>}
      </p>
      <div className="mt-1 text-[11px] text-slate-500">{hint}</div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [me, setMe] = useState<any>(null);
  const [leads, setLeads] = useState<any[]>([]);
  const [licences, setLicences] = useState<any[]>([]);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setMe(d.user || null));
    fetch("/api/dashboard").then((r) => r.json()).then(setData);
    fetch("/api/leads").then((r) => r.json()).then((d) => setLeads((d.leads || []).slice(0, 12)));
    fetch("/api/licences").then((r) => r.ok ? r.json() : { licences: [] }).then((d) => setLicences(d.licences || []));
  }, []);

  const filteredLeads = useMemo(
    () => (filter ? leads.filter((l) => l.stage === filter) : leads).slice(0, 8),
    [leads, filter]
  );

  if (!data) return <div className="flex justify-center py-20"><Spinner /></div>;
  const k = data.kpis;
  const canManage = me && (me.role === "OWNER" || me.role === "MANAGER");
  const revenue = Math.round(k.totalRevenue);
  const stockAlerts = k.lowStock + k.expiringSoon;
  const dueToday = Math.ceil(k.pendingFollowUps / 2);
  const dueWeek = k.pendingFollowUps - dueToday;

  const expiring = licences.filter((l) => l.daysToExpiry != null && l.daysToExpiry <= 180);
  const drugLic = expiring.filter((l) => /drug|pharmacy|sale/i.test(l.title + " " + (l.type || ""))).length;
  const otherLic = expiring.length - drugLic;

  return (
    <div className="space-y-5">
      {/* ===== Row 1: KPI cards ===== */}
      <Stagger className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Featured orange revenue card */}
        <motion.div
          whileHover={{ y: -2 }}
          className="relative overflow-hidden col-span-2 lg:col-span-1 bg-brand-orange rounded-2xl p-5 text-white shadow-[0_8px_24px_-8px_rgba(242,101,34,0.5)]"
        >
          <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-white/15 blur-md" />
          <div className="absolute -bottom-12 -left-8 w-28 h-28 rounded-full bg-white/10 blur-md" />
          <div className="relative flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-white/80">Monthly Revenue</p>
              <p className="mt-2 text-[28px] leading-9 font-bold tracking-tight tabular-nums">₹<AnimatedNumber value={revenue} /></p>
              <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-semibold">+18.4% vs last month</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/25 border border-white/30 flex items-center justify-center shrink-0">
              <Users size={17} className="text-white" />
            </div>
          </div>
        </motion.div>

        <WhiteStat label="Total Leads" value={k.totalLeads} hint={<span className="flex items-center gap-2 flex-wrap">{k.convertedLeads} converted <span className="rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 px-1.5 py-px text-[10px] font-semibold">{k.conversionRate}% conversion</span></span>} />
        <WhiteStat label="Pending Follow-ups" value={k.pendingFollowUps} hint={`${dueToday} due today · ${dueWeek} this week`} />
        <WhiteStat label="Stock & Expiry Alerts" value={stockAlerts} hint={`${k.lowStock} low stock · ${k.expiringSoon} expiring in 90d`} />
      </Stagger>

      {/* ===== Row 2: trend chart + licence renewals ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <FadeUp className="lg:col-span-2">
          <Card className="p-5 h-full">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-semibold text-[15px] text-brand-espresso">Lead Conversion Trend</h3>
                <p className="text-xs text-slate-400 mt-0.5">Daily leads vs conversions</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand-orange" /> Total Leads</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand-espresso" /> Converted</span>
                </div>
                <span className="rounded-lg border border-brand-line bg-brand-cream/60 px-2.5 py-1 text-[11px] font-medium text-slate-500">Jan - Dec</span>
              </div>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={data.trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} barCategoryGap="30%">
                  <defs>
                    <linearGradient id="peachFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F26522" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#F26522" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="0" stroke="#ECE7E1" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#A8A29E" }} tickFormatter={(d) => d.slice(5)} axisLine={false} tickLine={false} interval={4} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#A8A29E" }} axisLine={false} tickLine={false} width={30} />
                  <Tooltip contentStyle={tooltipStyle()} labelStyle={{ color: "#78716C" }} cursor={{ fill: "rgba(242,101,34,0.05)" }} />
                  <Legend content={() => null} />
                  <Bar dataKey="converted" name="Converted" fill="#D6CFC7" radius={[3, 3, 0, 0]} isAnimationActive animationDuration={900} />
                  <Area type="monotone" dataKey="leads" name="Total Leads" stroke="#F26522" strokeWidth={2} fill="url(#peachFill)" isAnimationActive animationDuration={1100} animationEasing="ease-out" dot={false} activeDot={{ r: 3.5, fill: "#F26522", strokeWidth: 0 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </FadeUp>

        {/* Licence & SOP renewals */}
        <FadeUp delay={0.06}>
          <Card className="p-5 h-full flex flex-col">
            <h3 className="font-semibold text-[15px] text-brand-espresso">Licence & SOP Renewals</h3>
            <div className="mt-4 flex items-end gap-2">
              <span className="text-4xl font-bold text-brand-orange tabular-nums">{expiring.length}</span>
              <span className="text-sm text-slate-500 pb-1">Expiring</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">Drug Licence & GST Registration • Within 180 days</p>
            <div className="mt-4 space-y-2">
              {expiring.slice(0, 2).map((l: any) => (
                <div key={l.id} className="flex items-center justify-between rounded-lg bg-brand-cream/70 border border-brand-line px-3 py-2">
                  <span className="text-xs font-medium text-slate-700 truncate">{l.title}</span>
                  <span className="text-[11px] text-brand-orange font-semibold tabular-nums shrink-0 ml-2">{l.daysToExpiry}d</span>
                </div>
              ))}
              {expiring.length === 0 && <p className="text-xs text-slate-400">No renewals due in the next 180 days</p>}
            </div>
            {expiring.length > 0 && (
              <div className="mt-4">
                <div className="flex h-2 rounded-full overflow-hidden bg-brand-peach">
                  <motion.div className="bg-brand-orange" initial={{ width: 0 }} animate={{ width: `${(drugLic / expiring.length) * 100}%` }} transition={{ duration: 0.8 }} />
                  <motion.div className="bg-brand-espresso" initial={{ width: 0 }} animate={{ width: `${(otherLic / expiring.length) * 100}%` }} transition={{ duration: 0.8 }} />
                </div>
                <div className="mt-2 flex items-center gap-4 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand-orange" /> Drug Licence</span>
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand-espresso" /> GST & Others</span>
                </div>
              </div>
            )}
            {canManage && (
              <Link href="/compliance" className="mt-auto pt-4">
                <span className="w-full inline-flex items-center justify-center gap-1 rounded-xl border border-brand-espresso/15 text-brand-espresso hover:bg-brand-peach text-[13px] font-semibold px-4 py-2.5 transition-colors">
                  View Rules & SOP <ChevronRight size={14} />
                </span>
              </Link>
            )}
          </Card>
        </FadeUp>
      </div>

      {/* ===== Row 3: leads table + espresso checklist ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent leads & pipeline */}
        <FadeUp className="lg:col-span-2">
          <Card className="p-5 h-full">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-semibold text-[15px] text-brand-espresso">Recent Leads & Pipeline</h3>
                <p className="text-xs text-slate-400 mt-0.5">Latest inbound leads across all channels</p>
              </div>
              <Link href="/leads" className="text-xs font-medium text-brand-orange hover:text-[#EA580C] transition-colors">View all →</Link>
            </div>
            <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    filter === f.id ? "bg-brand-espresso text-white" : "bg-brand-cream/70 text-slate-500 hover:bg-brand-peach hover:text-brand-orange border border-brand-line"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-[13px] min-w-[480px]">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-slate-400 border-b border-brand-line">
                    <th className="pb-2.5 font-medium">Name</th>
                    <th className="pb-2.5 font-medium">Type</th>
                    <th className="pb-2.5 font-medium">Source</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map((l) => {
                    const meta = STAGE_META[l.stage] || STAGE_META.NEW;
                    return (
                      <tr key={l.id} className="border-b border-brand-line/60 last:border-0 hover:bg-brand-peach/60 transition-colors">
                        <td className="py-2.5 pr-3">
                          <p className="font-medium text-brand-espresso">{l.name}</p>
                          <p className="text-[11px] text-slate-400">{l.phone}</p>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-500 max-w-[110px] truncate">{l.requirement || "General"}</td>
                        <td className="py-2.5 pr-3 text-slate-500">{SOURCE_LABELS[l.source] || l.source}</td>
                        <td className="py-2.5 pr-3">
                          <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.cls}`}>{meta.label}</span>
                        </td>
                        <td className="py-2.5 text-right text-slate-400 tabular-nums whitespace-nowrap">{timeAgo(l.createdAt)}</td>
                      </tr>
                    );
                  })}
                  {filteredLeads.length === 0 && (
                    <tr><td colSpan={5} className="py-8 text-center text-sm text-slate-400">No leads in this stage</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </FadeUp>

        {/* Espresso checklist card */}
        <FadeUp delay={0.06}>
          <div className="relative overflow-hidden rounded-2xl bg-brand-espresso text-white p-5 h-full flex flex-col shadow-[0_10px_30px_-10px_rgba(30,25,22,0.45)]">
            <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-brand-orange/15 blur-2xl" />
            <div className="relative flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-[15px]">Quick Follow-ups</h3>
                <p className="text-xs text-white/50 mt-0.5">Daily operations & checklist</p>
              </div>
              <ProgressRing pct={k.trainingPct} />
            </div>
            <div className="relative mt-5 space-y-3 flex-1">
              {[
                { label: "Complete SOP read-acknowledgement", done: true },
                { label: "Verify drug inspector notice", done: true },
                { label: `Call ${k.pendingFollowUps} pending leads`, done: false },
                { label: `Restock ${k.lowStock} low-stock batches`, done: false },
                { label: `Check ${k.expiringSoon} batches expiring in 90d`, done: false },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className={`w-[18px] h-[18px] rounded-md border flex items-center justify-center shrink-0 ${item.done ? "bg-brand-orange border-brand-orange" : "border-white/25"}`}>
                    {item.done && <Check size={11} strokeWidth={3} className="text-white" />}
                  </span>
                  <span className={`text-[13px] ${item.done ? "text-white/45 line-through" : "text-white/85"}`}>{item.label}</span>
                </div>
              ))}
            </div>
            <Link href="/leads" className="relative mt-5">
              <span className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-orange hover:bg-[#EA580C] text-white text-[13px] font-semibold px-4 py-2.5 shadow-[0_4px_14px_-3px_rgba(242,101,34,0.5)] transition-colors">
                View All Tasks <ChevronRight size={14} />
              </span>
            </Link>
            <p className="relative mt-3 text-center text-[10px] text-white/35">{k.trainingPct}% training done · {k.licenceRenewals} licence renewals pending</p>
          </div>
        </FadeUp>
      </div>
    </div>
  );
}
