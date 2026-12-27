import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

// Dashboard KPIs + chart data + activity feed
export async function GET() {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;

  const isEmployee = auth.user.role === "EMPLOYEE";
  const leadScope: any = isEmployee ? { assignedToId: auth.user.id } : {};

  const [
    totalLeads, convertedLeads, pendingFollowUps, lowStock, expiringSoon,
    licences, recentActivity, sourceGroups, stageGroups, campaigns,
  ] = await Promise.all([
    prisma.lead.count({ where: leadScope }),
    prisma.lead.count({ where: { ...leadScope, stage: "CONVERTED" } }),
    prisma.followUp.count({ where: { status: "PENDING", ...(isEmployee ? { assigneeId: auth.user.id } : {}) } }),
    prisma.inventoryBatch.count(),
    prisma.inventoryBatch.count({ where: { expiryDate: { lte: new Date(Date.now() + 90 * 864e5), gte: new Date() } } }),
    prisma.licenceSOP.count({ where: { expiryDate: { lte: new Date(Date.now() + 180 * 864e5), gte: new Date() } } }),
    prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { user: { select: { name: true } } } }),
    prisma.lead.groupBy({ by: ["source"], _count: true }),
    prisma.lead.groupBy({ by: ["stage"], _count: true }),
    prisma.campaign.findMany({ select: { name: true, platform: true, spend: true, leads: true, conversions: true } }),
  ]);

  // Low stock computed properly (lte reorderLevel can't be done in count) - fetch and filter
  const batches = await prisma.inventoryBatch.findMany({ select: { quantity: true, reorderLevel: true } });
  const lowStockCount = batches.filter((b) => b.quantity <= b.reorderLevel).length;

  // Lead trend: last 30 days by day
  const thirtyDaysAgo = new Date(Date.now() - 30 * 864e5);
  const leadsInRange = await prisma.lead.findMany({
    where: { ...leadScope, createdAt: { gte: thirtyDaysAgo } },
    select: { createdAt: true, stage: true },
  });
  const trendMap: Record<string, { leads: number; converted: number }> = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5);
    trendMap[d.toISOString().slice(0, 10)] = { leads: 0, converted: 0 };
  }
  for (const l of leadsInRange) {
    const key = l.createdAt.toISOString().slice(0, 10);
    if (trendMap[key]) {
      trendMap[key].leads++;
      if (l.stage === "CONVERTED") trendMap[key].converted++;
    }
  }
  const trend = Object.entries(trendMap).map(([date, v]) => ({ date, ...v }));

  // Training completion %
  const [modulesTotal, completed] = await Promise.all([
    prisma.trainingModule.count(),
    isEmployee
      ? prisma.trainingRecord.count({ where: { userId: auth.user.id, status: "COMPLETED" } })
      : prisma.trainingRecord.count({ where: { status: "COMPLETED" } }),
  ]);
  const trainingPct = modulesTotal ? Math.round((completed / (isEmployee ? modulesTotal : modulesTotal * Math.max(1, await prisma.user.count({ where: { role: "EMPLOYEE" } })))) * 100) : 0;

  // Sales last 30 days
  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: thirtyDaysAgo } },
    select: { total: true, createdAt: true },
  });
  const salesTrendMap: Record<string, number> = {};
  for (const o of orders) {
    const key = o.createdAt.toISOString().slice(0, 10);
    salesTrendMap[key] = (salesTrendMap[key] || 0) + o.total;
  }
  const salesTrend = Object.keys(trendMap).map((date) => ({ date, revenue: salesTrendMap[date] || 0 }));

  return NextResponse.json({
    kpis: {
      totalLeads,
      convertedLeads,
      conversionRate: totalLeads ? Math.round((convertedLeads / totalLeads) * 100) : 0,
      pendingFollowUps,
      lowStock: lowStockCount,
      expiringSoon,
      licenceRenewals: licences,
      trainingPct,
      totalRevenue: orders.reduce((s, o) => s + o.total, 0),
    },
    trend,
    salesTrend,
    sources: sourceGroups.map((s) => ({ source: s.source, count: s._count })),
    stages: stageGroups.map((s) => ({ stage: s.stage, count: s._count })),
    campaigns,
    activity: recentActivity,
  });
}
