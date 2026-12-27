import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

const schema = z.object({
  name: z.string().min(1),
  composition: z.string().optional(),
  uses: z.string().optional(),
  dosage: z.string().optional(),
  sideEffects: z.string().optional(),
  price: z.number().min(0).default(0),
  brandId: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const q = req.nextUrl.searchParams.get("q");
  const where: any = {};
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { composition: { contains: q, mode: "insensitive" } },
    ];
  }
  const products = await prisma.product.findMany({
    where,
    include: {
      brand: { select: { name: true } },
      batches: true,
    },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const product = await prisma.product.create({ data: body.data });
  return NextResponse.json({ product }, { status: 201 });
}
