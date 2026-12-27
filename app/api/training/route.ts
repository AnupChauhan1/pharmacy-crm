import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

export async function GET() {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;

  const modules = await prisma.trainingModule.findMany({
    include: {
      docs: { include: { product: { select: { name: true } } } },
      records: auth.user.role === "EMPLOYEE" ? { where: { userId: auth.user.id } } : undefined,
    },
  });

  // Per-employee progress for MANAGER+
  let teamProgress: any[] = [];
  if (auth.user.role !== "EMPLOYEE") {
    const users = await prisma.user.findMany({ where: { role: "EMPLOYEE", active: true }, select: { id: true, name: true } });
    teamProgress = await Promise.all(
      users.map(async (u) => {
        const [total, completed] = await Promise.all([
          prisma.trainingModule.count(),
          prisma.trainingRecord.count({ where: { userId: u.id, status: "COMPLETED" } }),
        ]);
        return { userId: u.id, name: u.name, total, completed, pct: total ? Math.round((completed / total) * 100) : 0 };
      })
    );
  }

  return NextResponse.json({ modules, teamProgress, myId: auth.user.id });
}
