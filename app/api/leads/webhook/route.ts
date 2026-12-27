import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { LeadSource } from "@prisma/client";

// Public webhook endpoint for Facebook / Instagram / Google Ads / Website lead forms.
// Configure these URLs in Meta Lead Ads, Google Ads webhook, or your website form.
const schema = z.object({
  name: z.string().min(1),
  phone: z.string().min(5),
  email: z.string().email().optional().or(z.literal("")),
  source: z.nativeEnum(LeadSource).optional(),
  requirement: z.string().optional(),
  sourceRef: z.string().optional(),
  // platform hint for generic website posts
  platform: z.enum(["facebook", "instagram", "google", "website"]).optional(),
});

const PLATFORM_MAP: Record<string, LeadSource> = {
  facebook: LeadSource.FACEBOOK,
  instagram: LeadSource.INSTAGRAM,
  google: LeadSource.GOOGLE_ADS,
  website: LeadSource.WEBSITE,
};

export async function POST(req: NextRequest) {
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) {
    return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  }
  const source = body.data.source ?? (body.data.platform ? PLATFORM_MAP[body.data.platform] : LeadSource.WEBSITE);

  // Auto round-robin assign among employees
  const employees = await prisma.user.findMany({ where: { role: "EMPLOYEE", active: true } });
  let assignedToId: string | null = null;
  if (employees.length) {
    const loads = await Promise.all(employees.map(async (e) => ({ id: e.id, n: await prisma.lead.count({ where: { assignedToId: e.id } }) })));
    loads.sort((a, b) => a.n - b.n);
    assignedToId = loads[0].id;
  }

  const lead = await prisma.lead.create({
    data: {
      name: body.data.name,
      phone: body.data.phone,
      email: body.data.email || null,
      source,
      requirement: body.data.requirement,
      sourceRef: body.data.sourceRef,
      assignedToId,
      stage: assignedToId ? "ASSIGNED" : "NEW",
    },
  });
  await prisma.activityLog.create({
    data: { action: "WEBHOOK_LEAD", entity: "Lead", entityId: lead.id, detail: `${lead.name} via ${source} webhook` },
  });
  await prisma.notification.createMany({
    data: employees.map((e) => ({
      userId: assignedToId === e.id ? e.id : null,
      type: "GENERAL" as const,
      title: "New lead received",
      message: `${lead.name} - ${lead.phone} (${source})`,
    })),
  });
  return NextResponse.json({ ok: true, leadId: lead.id }, { status: 201 });
}
