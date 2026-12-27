import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

export async function GET() {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const where: any = {};
  if (auth.user.role === "EMPLOYEE") where.userId = auth.user.id;
  const notifications = await prisma.notification.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  const unread = await prisma.notification.count({ where: { ...where, read: false } });
  return NextResponse.json({ notifications, unread });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const { id } = await req.json().catch(() => ({}));
  if (id === "all") {
    const where: any = { read: false };
    if (auth.user.role === "EMPLOYEE") where.userId = auth.user.id;
    await prisma.notification.updateMany({ where, data: { read: true } });
  } else if (id) {
    await prisma.notification.updateMany({ where: { id }, data: { read: true } });
  }
  return NextResponse.json({ ok: true });
}
