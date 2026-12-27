import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

const schema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
});

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const customer = await prisma.customer.findUnique({
    where: { id: params.id },
    include: {
      owner: { select: { name: true } },
      orders: { include: { items: { include: { product: true } } }, orderBy: { createdAt: "desc" } },
      leads: { select: { id: true, name: true, stage: true, source: true, createdAt: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!customer) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ customer });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const customer = await prisma.customer.update({ where: { id: params.id }, data: body.data });
  return NextResponse.json({ customer });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("OWNER");
  if ("error" in auth) return auth.error;
  await prisma.customer.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
