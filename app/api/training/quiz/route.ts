import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

const schema = z.object({
  moduleId: z.string().min(1),
  answers: z.array(z.number().int()).min(1),
});

// Submit quiz answers; score calculated server-side
export async function POST(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const mod = await prisma.trainingModule.findUnique({ where: { id: body.data.moduleId } });
  if (!mod || !mod.quiz) return NextResponse.json({ error: "Module has no quiz" }, { status: 400 });

  const quiz = mod.quiz as { questions: { q: string; options: string[]; answerIndex: number }[] };
  const questions = quiz.questions || [];
  let score = 0;
  questions.forEach((q, i) => {
    if (body.data.answers[i] === q.answerIndex) score++;
  });

  await prisma.quizAttempt.create({
    data: { moduleId: body.data.moduleId, userId: auth.user.id, score, total: questions.length },
  });
  const record = await prisma.trainingRecord.upsert({
    where: { moduleId_userId: { moduleId: body.data.moduleId, userId: auth.user.id } },
    update: { status: "COMPLETED", score, completedAt: new Date() },
    create: { moduleId: body.data.moduleId, userId: auth.user.id, status: "COMPLETED", score, completedAt: new Date() },
  });
  return NextResponse.json({ score, total: questions.length, record });
}
