import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

const schema = z.object({
  name: z.string().min(1),
  manufacturer: z.string().optional(),
  contactName: z.string().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().optional(),
  website: z.string().optional(),
});

export async function GET() {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const brands = await prisma.brand.findMany({
    include: { _count: { select: { products: true, docs: true } } },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ brands });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const brand = await prisma.brand.create({ data: body.data });
  return NextResponse.json({ brand }, { status: 201 });
}
