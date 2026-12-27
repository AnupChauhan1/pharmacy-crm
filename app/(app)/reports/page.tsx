"use client";

import { useEffect, useState } from "react";
import { Download, TrendingUp, Users, Package } from "lucide-react";
import { Card, Badge, Spinner } from "@/components/ui";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

export default function ReportsPage() {
  const [dash, setDash] = useState<any>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard").then((r) => r.json()),
      fetch("/api/campaigns").then((r) => r.json()),
      fetch("/api/users").then((r) => r.json()),
    ]).then(([d, c, u]) => {
      setDash(d); setCampaigns(c.campaigns || []); setUsers(u.users || []); setLoading(false);
    });
  }, []);

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>;

  const revenueByDay = (dash?.salesTrend || []).map((d: any) => ({ name: d.date.slice(5), revenue: d.revenue }));
  const sourceData = (dash?.sources || []).map((s: any) => ({ name: s.source.replace(/_/g, " "), value: s.count }));
  const COLORS = ["#6366f1", "#ec4899", "#f59e0b", "#10b981", "#8b5cf6"];

  // Employee leaderboard from lead counts
  const leaderboard = users
    .filter((u) => u.role === "EMPLOYEE")
    .map((u) => ({ name: u.name, leads: u._count?.assignedLeads || 0 }))
    .sort((a, b) => b.leads - a.leads);

  return (
    <div className="space-y-6">
      {/* Export buttons */}
      <div className="flex flex-wrap gap-2">
        {[["sales", "Sales Report"], ["leads", "Leads Report"], ["inventory", "Inventory Report"]].map(([type, label]) => (
          <a key={type} href={`/api/reports/export?type=${type}`} className="inline-flex items-center gap-2 rounded-lg bg-white dark:bg-darkcard border border-slate-200 dark:border-slate-800 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800">
            <Download size={15} /> {label} (CSV)
          </a>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><TrendingUp size={17} className="text-emerald-500" /> Revenue Trend (30 days)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${v}`} />
                <Tooltip formatter={(v: any) => `₹${Number(v).toLocaleString("en-IN")}`} />
                <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} name="Revenue" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Users size={17} className="text-indigo-500" /> Lead Source Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={sourceData} dataKey="value" nameKey="name" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {sourceData.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Source ROI */}
        <Card className="p-5">
          <h3 className="font-semibold mb-4">Lead Source ROI</h3>
          <div className="space-y-3">
            {campaigns.map((c) => (
              <div key={c.id} className="flex items-center gap-4">
                <div className="w-36 truncate text-sm font-medium">{c.name}</div>
                <div className="flex-1">
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.min(100, (c.conversions / Math.max(1, c.leads)) * 500)}%` }} />
                  </div>
                </div>
                <div className="text-right text-xs text-slate-500 w-32">
                  {c.leads} leads · {c.conversions} conv<br />₹{c.spend.toLocaleString("en-IN")} spend
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Employee leaderboard */}
        <Card className="p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Package size={17} className="text-amber-500" /> Employee Performance</h3>
          <div className="space-y-3">
            {leaderboard.map((e, i) => (
              <div key={e.name} className="flex items-center gap-3">
                <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" : "bg-slate-100 text-slate-500 dark:bg-slate-800"}`}>{i + 1}</span>
                <span className="flex-1 text-sm font-medium">{e.name}</span>
                <Badge color="blue">{e.leads} leads assigned</Badge>
              </div>
            ))}
            {leaderboard.length === 0 && <p className="text-sm text-slate-400">No employees</p>}
          </div>
        </Card>
      </div>

      {/* Sales summary table */}
      <Card className="p-5">
        <h3 className="font-semibold mb-4">Sales Summary (30 days)</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 p-4 text-center">
            <p className="text-2xl font-bold text-emerald-600">₹{(dash?.salesTrend || []).reduce((s: number, d: any) => s + d.revenue, 0).toLocaleString("en-IN")}</p>
            <p className="text-xs text-slate-500 mt-1">Total Revenue</p>
          </div>
          <div className="rounded-lg bg-indigo-50 dark:bg-indigo-950/30 p-4 text-center">
            <p className="text-2xl font-bold text-indigo-600">{dash?.kpis?.convertedLeads || 0}</p>
            <p className="text-xs text-slate-500 mt-1">Conversions</p>
          </div>
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/30 p-4 text-center">
            <p className="text-2xl font-bold text-amber-600">{campaigns.reduce((s: number, c: any) => s + c.spend, 0).toLocaleString("en-IN")}</p>
            <p className="text-xs text-slate-500 mt-1">Ad Spend (₹)</p>
          </div>
          <div className="rounded-lg bg-purple-50 dark:bg-purple-950/30 p-4 text-center">
            <p className="text-2xl font-bold text-purple-600">{campaigns.reduce((s: number, c: any) => s + c.leads, 0)}</p>
            <p className="text-xs text-slate-500 mt-1">Campaign Leads</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
