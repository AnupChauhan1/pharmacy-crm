import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { LeadSource } from "@prisma/client";

const schema = z.object({
  name: z.string().min(1),
  phone: z.string().min(5),
  email: z.string().email().optional().or(z.literal("")),
  source: z.nativeEnum(LeadSource).default(LeadSource.MANUAL),
  requirement: z.string().optional(),
  quoteAmount: z.number().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const { quoteAmount, ...data } = body.data;
  // Manual entries start unassigned unless a manager/owner assigns
  const autoAssign = auth.user.role !== "EMPLOYEE";
  let assignedToId: string | null = null;
  if (autoAssign) {
    const employees = await prisma.user.findMany({ where: { role: "EMPLOYEE", active: true } });
    if (employees.length) {
      const loads = await Promise.all(employees.map(async (e) => ({ id: e.id, n: await prisma.lead.count({ where: { assignedToId: e.id } }) })));
      loads.sort((a, b) => a.n - b.n);
      assignedToId = loads[0].id;
    }
  }
  const lead = await prisma.lead.create({
    data: {
      ...data,
      quoteAmount: quoteAmount ?? null,
      assignedToId,
      stage: assignedToId ? "ASSIGNED" : "NEW",
    },
    include: { assignedTo: { select: { id: true, name: true } } },
  });
  await prisma.activityLog.create({
    data: { userId: auth.user.id, action: "LEAD_CREATED", entity: "Lead", entityId: lead.id, detail: `Manual entry: ${lead.name}` },
  });
  return NextResponse.json({ lead }, { status: 201 });
}
