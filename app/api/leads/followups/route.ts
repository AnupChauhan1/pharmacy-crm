import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { LeadStage } from "@prisma/client";

const schema = z.object({
  leadId: z.string().min(1),
  title: z.string().min(1),
  dueAt: z.string().min(1),
  note: z.string().optional(),
  assigneeId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const status = req.nextUrl.searchParams.get("status") || "PENDING";
  const where: any = { status };
  if (auth.user.role === "EMPLOYEE") where.assigneeId = auth.user.id;
  const followUps = await prisma.followUp.findMany({
    where,
    include: { lead: { select: { id: true, name: true, phone: true, stage: true } }, assignee: { select: { name: true } } },
    orderBy: { dueAt: "asc" },
    take: 100,
  });
  return NextResponse.json({ followUps });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const lead = await prisma.lead.findUnique({ where: { id: body.data.leadId } });
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  if (auth.user.role === "EMPLOYEE" && lead.assignedToId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const followUp = await prisma.followUp.create({
    data: {
      leadId: body.data.leadId,
      title: body.data.title,
      dueAt: new Date(body.data.dueAt),
      note: body.data.note,
      assigneeId: body.data.assigneeId || lead.assignedToId || auth.user.id,
    },
  });
  // Adding a follow-up implies we're in FOLLOW_UP stage if already contacted
  if (!["NEW", "CONVERTED"].includes(lead.stage)) {
    await prisma.lead.update({ where: { id: lead.id }, data: { stage: LeadStage.FOLLOW_UP } });
  }
  return NextResponse.json({ followUp }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const body = z.object({ id: z.string(), status: z.enum(["PENDING", "DONE", "CANCELLED"]) }).safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const fu = await prisma.followUp.findUnique({ where: { id: body.data.id } });
  if (!fu) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (auth.user.role === "EMPLOYEE" && fu.assigneeId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const updated = await prisma.followUp.update({ where: { id: body.data.id }, data: { status: body.data.status } });
  return NextResponse.json({ followUp: updated });
}
