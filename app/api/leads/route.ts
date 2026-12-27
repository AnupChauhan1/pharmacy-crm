import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { LeadSource, LeadStage } from "@prisma/client";

// Public + authenticated lead ingestion (Facebook/Instagram/Google/Website webhooks, manual entry)
const schema = z.object({
  name: z.string().min(1),
  phone: z.string().min(5),
  email: z.string().email().optional().or(z.literal("")),
  source: z.nativeEnum(LeadSource).default(LeadSource.MANUAL),
  requirement: z.string().optional(),
  sourceRef: z.string().optional(),
  assign: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) {
    return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  }
  const { source, assign, ...data } = body.data;

  // Auto round-robin assignment among active employees when requested
  let assignedToId: string | null = null;
  if (assign || source !== LeadSource.MANUAL) {
    const employees = await prisma.user.findMany({
      where: { role: "EMPLOYEE", active: true },
      orderBy: { createdAt: "asc" },
    });
    if (employees.length) {
      const count = await prisma.lead.count({ where: { assignedToId: employees[0].id } });
      // simple round robin by least assigned
      const loads = await Promise.all(
        employees.map(async (e) => ({ id: e.id, n: await prisma.lead.count({ where: { assignedToId: e.id } }) }))
      );
      loads.sort((a, b) => a.n - b.n);
      assignedToId = loads[0].id;
      void count;
    }
  }

  const stage = assignedToId ? LeadStage.ASSIGNED : LeadStage.NEW;
  const lead = await prisma.lead.create({
    data: { ...data, source, assignedToId, stage },
    include: { assignedTo: { select: { id: true, name: true } } },
  });
  await prisma.activityLog.create({
    data: { action: "LEAD_CREATED", entity: "Lead", entityId: lead.id, detail: `${lead.name} via ${source}` },
  });
  return NextResponse.json({ lead }, { status: 201 });
}

// Authenticated lead list with filters; employees see only their assigned leads
export async function GET(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const { user } = auth;

  const sp = req.nextUrl.searchParams;
  const stage = sp.get("stage");
  const source = sp.get("source");
  const assignee = sp.get("assignee");
  const q = sp.get("q");

  const where: any = {};
  if (user.role === "EMPLOYEE") where.assignedToId = user.id;
  else if (assignee) where.assignedToId = assignee === "unassigned" ? null : assignee;
  if (stage) where.stage = stage as LeadStage;
  if (source) where.source = source as LeadSource;
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { email: { contains: q, mode: "insensitive" } },
    ];
  }

  const leads = await prisma.lead.findMany({
    where,
    include: {
      assignedTo: { select: { id: true, name: true, role: true } },
      _count: { select: { notes: true, followUps: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ leads });
}
