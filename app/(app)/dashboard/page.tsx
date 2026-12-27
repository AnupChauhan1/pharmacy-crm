"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar, Legend,
} from "recharts";
import { KpiCard, Card, Badge, Spinner } from "@/components/ui";
import { Users, UserCheck, Bell, AlertTriangle, CalendarClock, GraduationCap, FileWarning, Plus, Wallet } from "lucide-react";

const SOURCE_COLORS: Record<string, string> = {
  FACEBOOK: "#6366f1", INSTAGRAM: "#ec4899", GOOGLE_ADS: "#f59e0b", WEBSITE: "#10b981", MANUAL: "#8b5cf6",
};
const STAGE_COLORS: Record<string, string> = {
  NEW: "#94a3b8", ASSIGNED: "#3b82f6", CONTACTED: "#8b5cf6", FOLLOW_UP: "#f59e0b", NEGOTIATION: "#f97316", CONVERTED: "#10b981",
};

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [role, setRole] = useState<string>("");

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setRole(d.user?.role || ""));
    fetch("/api/dashboard").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <div className="flex justify-center py-20"><Spinner /></div>;
  const k = data.kpis;

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard title="Total Leads" value={k.totalLeads} gradient="kpi-gradient-1" icon={<Users size={56} />} sub={`${k.conversionRate}% conversion`} />
        <KpiCard title="Converted" value={k.convertedLeads} gradient="kpi-gradient-2" icon={<UserCheck size={56} />} sub="Customers created" />
        <KpiCard title="Pending Follow-ups" value={k.pendingFollowUps} gradient="kpi-gradient-3" icon={<Bell size={56} />} sub="Due reminders" />
        <KpiCard title="Low Stock" value={k.lowStock} gradient="kpi-gradient-4" icon={<AlertTriangle size={56} />} sub="Below reorder level" />
        <KpiCard title="Expiry (90d)" value={k.expiringSoon} gradient="kpi-gradient-5" icon={<CalendarClock size={56} />} sub="Batches expiring" />
        <KpiCard title="Training Done" value={`${k.trainingPct}%`} gradient="kpi-gradient-6" icon={<GraduationCap size={56} />} sub="Completion rate" />
      </div>

      {(role === "OWNER" || role === "MANAGER") && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <KpiCard title="Revenue (30d)" value={`₹${k.totalRevenue.toLocaleString("en-IN")}`} gradient="kpi-gradient-2" icon={<Wallet size={56} />} sub="From orders" />
          <KpiCard title="Licence Renewals" value={k.licenceRenewals} gradient="kpi-gradient-3" icon={<FileWarning size={56} />} sub="Expiring within 180 days" />
          <Link href="/leads" className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white p-5 flex items-center gap-3 shadow-lg transition-colors">
            <Plus size={28} />
            <div><p className="font-semibold">Quick Action</p><p className="text-sm text-indigo-200">Add New Lead / Follow-up</p></div>
          </Link>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5">
          <h3 className="font-semibold mb-4">Lead Conversion Trend (30 days)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} /><stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area type="monotone" dataKey="leads" stroke="#6366f1" fill="url(#g1)" name="Leads" />
                <Area type="monotone" dataKey="converted" stroke="#10b981" fill="transparent" name="Converted" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold mb-4">Lead Sources</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.sources} dataKey="count" nameKey="source" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {data.sources.map((s: any) => <Cell key={s.source} fill={SOURCE_COLORS[s.source] || "#94a3b8"} />)}
                </Pie>
                <Tooltip />
                <Legend formatter={(v) => <span className="text-xs">{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pipeline summary */}
        <Card className="p-5">
          <h3 className="font-semibold mb-4">Pipeline</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.stages} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="stage" width={90} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {data.stages.map((s: any) => <Cell key={s.stage} fill={STAGE_COLORS[s.stage] || "#94a3b8"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Recent activity */}
        <Card className="lg:col-span-2 p-5">
          <h3 className="font-semibold mb-4">Recent Activity</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {data.activity.map((a: any) => (
              <div key={a.id} className="flex items-start gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-slate-700 dark:text-slate-300">
                    <span className="font-medium">{a.action.replace(/_/g, " ").toLowerCase()}</span>
                    {a.detail && <span className="text-slate-500 dark:text-slate-400"> — {a.detail}</span>}
                  </p>
                  <p className="text-xs text-slate-400">{a.user?.name || "System"} · {new Date(a.createdAt).toLocaleString("en-IN")}</p>
                </div>
              </div>
            ))}
            {data.activity.length === 0 && <p className="text-sm text-slate-400">No activity yet</p>}
          </div>
        </Card>
      </div>

      {/* Campaign ROI mini */}
      {(role === "OWNER" || role === "MANAGER") && (
        <Card className="p-5">
          <h3 className="font-semibold mb-4">Campaign Performance</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {data.campaigns.map((c: any) => {
              const roi = c.spend > 0 ? ((c.conversions / c.spend) * 1000).toFixed(1) : "0";
              return (
                <div key={c.name} className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
                  <p className="text-xs font-medium text-slate-500 truncate">{c.name}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-sm font-bold">{c.leads} leads</span>
                    <Badge color={c.conversions > 0 ? "green" : "slate"}>{c.conversions} conv</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Spend ₹{c.spend.toLocaleString("en-IN")} · ROI {roi}/₹1k</p>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
