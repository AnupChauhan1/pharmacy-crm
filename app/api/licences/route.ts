import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { LicenceType } from "@prisma/client";

const schema = z.object({
  title: z.string().min(1),
  type: z.nativeEnum(LicenceType),
  licenceNo: z.string().optional(),
  authority: z.string().optional(),
  issueDate: z.string().optional(),
  expiryDate: z.string().optional(),
  documentUrl: z.string().optional(),
});

export async function GET() {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const licences = await prisma.licenceSOP.findMany({ orderBy: { expiryDate: "asc" } });
  const now = Date.now();
  const day = 864e5;
  const enriched = licences.map((l) => ({
    ...l,
    daysToExpiry: l.expiryDate ? Math.ceil((l.expiryDate.getTime() - now) / day) : null,
  }));
  return NextResponse.json({ licences: enriched });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("OWNER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const licence = await prisma.licenceSOP.create({
    data: {
      ...body.data,
      issueDate: body.data.issueDate ? new Date(body.data.issueDate) : null,
      expiryDate: body.data.expiryDate ? new Date(body.data.expiryDate) : null,
    },
  });
  return NextResponse.json({ licence }, { status: 201 });
}
