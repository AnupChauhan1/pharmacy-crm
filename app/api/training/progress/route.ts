import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { TrainingStatus } from "@prisma/client";

// Update own training record status / mark module started or completed
const schema = z.object({
  moduleId: z.string().min(1),
  status: z.nativeEnum(TrainingStatus),
  score: z.number().int().min(0).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const record = await prisma.trainingRecord.upsert({
    where: { moduleId_userId: { moduleId: body.data.moduleId, userId: auth.user.id } },
    update: { status: body.data.status, score: body.data.score ?? null, completedAt: body.data.status === "COMPLETED" ? new Date() : null },
    create: { moduleId: body.data.moduleId, userId: auth.user.id, status: body.data.status, score: body.data.score ?? null, completedAt: body.data.status === "COMPLETED" ? new Date() : null },
  });
  return NextResponse.json({ record });
}
