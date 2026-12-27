import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { InteractionType } from "@prisma/client";

const schema = z.object({
  content: z.string().min(1),
  type: z.nativeEnum(InteractionType).default("NOTE"),
});

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const lead = await prisma.lead.findUnique({ where: { id: params.id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (auth.user.role === "EMPLOYEE" && lead.assignedToId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const notes = await prisma.leadNote.findMany({
    where: { leadId: params.id },
    include: { author: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ notes });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const lead = await prisma.lead.findUnique({ where: { id: params.id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (auth.user.role === "EMPLOYEE" && lead.assignedToId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const note = await prisma.leadNote.create({
    data: { leadId: params.id, authorId: auth.user.id, content: body.data.content, type: body.data.type },
  });
  // Logging call/whatsapp/email advances CONTACTED stage automatically
  if (["CALL", "WHATSAPP", "EMAIL"].includes(body.data.type) && lead.stage === "NEW") {
    await prisma.lead.update({ where: { id: params.id }, data: { stage: "CONTACTED" } });
  }
  return NextResponse.json({ note }, { status: 201 });
}
