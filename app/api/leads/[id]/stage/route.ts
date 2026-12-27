import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { LeadStage } from "@prisma/client";

const schema = z.object({ stage: z.nativeEnum(LeadStage) });

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const lead = await prisma.lead.findUnique({ where: { id: params.id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (auth.user.role === "EMPLOYEE" && lead.assignedToId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  if (body.data.stage === "CONVERTED") {
    return NextResponse.json({ error: "Use /convert endpoint" }, { status: 400 });
  }
  const updated = await prisma.lead.update({ where: { id: params.id }, data: { stage: body.data.stage } });
  await prisma.activityLog.create({
    data: { userId: auth.user.id, action: "STAGE_CHANGED", entity: "Lead", entityId: params.id, detail: `${lead.stage} -> ${body.data.stage}` },
  });
  return NextResponse.json({ lead: updated });
}
