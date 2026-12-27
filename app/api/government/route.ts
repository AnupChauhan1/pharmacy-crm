import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { InspectionStatus } from "@prisma/client";

const schema = z.object({
  inspector: z.string().min(1),
  designation: z.string().optional(),
  department: z.string().optional(),
  scheduledAt: z.string().optional(),
  notes: z.string().optional(),
});

export async function GET() {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const inspections = await prisma.govtInspection.findMany({ orderBy: { scheduledAt: "desc" } });
  return NextResponse.json({ inspections });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const inspection = await prisma.govtInspection.create({
    data: { ...body.data, scheduledAt: body.data.scheduledAt ? new Date(body.data.scheduledAt) : null },
  });
  return NextResponse.json({ inspection }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = z.object({ id: z.string(), status: z.nativeEnum(InspectionStatus), notes: z.string().optional() }).safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  const { id, ...data } = body.data;
  const inspection = await prisma.govtInspection.update({ where: { id }, data });
  return NextResponse.json({ inspection });
}
