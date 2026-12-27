import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

const schema = z.object({
  name: z.string().min(1),
  phone: z.string().min(5),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const q = req.nextUrl.searchParams.get("q");
  const where: any = {};
  if (auth.user.role === "EMPLOYEE") {
    where.OR = [{ ownerId: auth.user.id }, { leads: { some: { assignedToId: auth.user.id } } }];
  }
  if (q) {
    where.AND = [{
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    }];
  }
  const customers = await prisma.customer.findMany({
    where,
    include: {
      owner: { select: { name: true } },
      orders: { include: { items: { include: { product: { select: { name: true } } } } }, orderBy: { createdAt: "desc" }, take: 10 },
      _count: { select: { leads: true, orders: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ customers });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const customer = await prisma.customer.create({
    data: { ...body.data, source: "MANUAL", ownerId: auth.user.role === "OWNER" ? null : auth.user.id },
  });
  return NextResponse.json({ customer }, { status: 201 });
}
