import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { CampaignPlatform } from "@prisma/client";

const schema = z.object({
  name: z.string().min(1),
  platform: z.nativeEnum(CampaignPlatform),
  budget: z.number().min(0).default(0),
  spend: z.number().min(0).default(0),
  leads: z.number().int().min(0).default(0),
  conversions: z.number().int().min(0).default(0),
  status: z.string().default("ACTIVE"),
});

export async function GET() {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const campaigns = await prisma.campaign.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ campaigns });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const campaign = await prisma.campaign.create({ data: body.data });
  return NextResponse.json({ campaign }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = z.object({ id: z.string(), status: z.string().optional(), spend: z.number().optional(), leads: z.number().optional(), conversions: z.number().optional() }).safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const { id, ...data } = body.data;
  const campaign = await prisma.campaign.update({ where: { id }, data });
  return NextResponse.json({ campaign });
}
