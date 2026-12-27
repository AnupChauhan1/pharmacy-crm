import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

const schema = z.object({ userId: z.string().nullable() });

// MANAGER+ can assign/reassign leads to employees
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  if (body.data.userId) {
    const target = await prisma.user.findUnique({ where: { id: body.data.userId } });
    if (!target || target.role !== "EMPLOYEE" || !target.active) {
      return NextResponse.json({ error: "Invalid assignee" }, { status: 400 });
    }
  }
  const lead = await prisma.lead.update({
    where: { id: params.id },
    data: { assignedToId: body.data.userId },
    include: { assignedTo: { select: { id: true, name: true } } },
  });
  await prisma.activityLog.create({
    data: { userId: auth.user.id, action: "LEAD_ASSIGNED", entity: "Lead", entityId: params.id, detail: `Assigned to ${lead.assignedTo?.name ?? "unassigned"}` },
  });
  return NextResponse.json({ lead });
}
