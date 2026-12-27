import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

const schema = z.object({
  name: z.string().min(1).optional(),
  composition: z.string().optional(),
  uses: z.string().optional(),
  dosage: z.string().optional(),
  sideEffects: z.string().optional(),
  price: z.number().min(0).optional(),
  brandId: z.string().nullable().optional(),
});

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: { brand: true, batches: true, orderItems: { include: { order: true } } },
  });
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ product });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const product = await prisma.product.update({ where: { id: params.id }, data: body.data });
  return NextResponse.json({ product });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("OWNER");
  if ("error" in auth) return auth.error;
  await prisma.product.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
