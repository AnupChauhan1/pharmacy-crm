import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

import { LicenceType } from "@prisma/client";

const schema = z.object({
  title: z.string().min(1).optional(),
  type: z.nativeEnum(LicenceType).optional(),
  licenceNo: z.string().optional(),
  authority: z.string().optional(),
  issueDate: z.string().nullable().optional(),
  expiryDate: z.string().nullable().optional(),
  documentUrl: z.string().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("OWNER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const { issueDate, expiryDate, ...rest } = body.data;
  const licence = await prisma.licenceSOP.update({
    where: { id: params.id },
    data: {
      ...rest,
      ...(issueDate !== undefined ? { issueDate: issueDate ? new Date(issueDate) : null } : {}),
      ...(expiryDate !== undefined ? { expiryDate: expiryDate ? new Date(expiryDate) : null } : {}),
    },
  });
  return NextResponse.json({ licence });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("OWNER");
  if ("error" in auth) return auth.error;
  await prisma.licenceSOP.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
