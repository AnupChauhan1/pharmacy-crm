import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { LeadStage } from "@prisma/client";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const lead = await prisma.lead.findUnique({
    where: { id: params.id },
    include: {
      assignedTo: { select: { id: true, name: true, role: true } },
      notes: { include: { author: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      followUps: { include: { assignee: { select: { name: true } } }, orderBy: { dueAt: "asc" } },
      customer: true,
    },
  });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (auth.user.role === "EMPLOYEE" && lead.assignedToId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json({ lead });
}

const patchSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  requirement: z.string().optional(),
  quoteAmount: z.number().nullable().optional(),
  stage: z.nativeEnum(LeadStage).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const lead = await prisma.lead.findUnique({ where: { id: params.id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (auth.user.role === "EMPLOYEE" && lead.assignedToId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  // Only MANAGER+ can move to CONVERTED via generic patch; conversion has its own endpoint
  const body = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  if (body.data.stage === "CONVERTED" && auth.user.role === "EMPLOYEE") {
    return NextResponse.json({ error: "Use the convert endpoint" }, { status: 400 });
  }
  const updated = await prisma.lead.update({ where: { id: params.id }, data: body.data });
  await prisma.activityLog.create({
    data: { userId: auth.user.id, action: "LEAD_UPDATED", entity: "Lead", entityId: params.id, detail: JSON.stringify(body.data) },
  });
  return NextResponse.json({ lead: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  await prisma.lead.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
