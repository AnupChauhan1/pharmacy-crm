import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { RoleName } from "@prisma/client";

export async function GET() {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true, phone: true, active: true, createdAt: true, _count: { select: { assignedLeads: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ users });
}

const schema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.nativeEnum(RoleName),
  phone: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole("OWNER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const exists = await prisma.user.findUnique({ where: { email: body.data.email } });
  if (exists) return NextResponse.json({ error: "Email already in use" }, { status: 400 });
  const user = await prisma.user.create({
    data: { ...body.data, passwordHash: await bcrypt.hash(body.data.password, 10) },
    select: { id: true, name: true, email: true, role: true, phone: true, active: true },
  });
  return NextResponse.json({ user }, { status: 201 });
}
