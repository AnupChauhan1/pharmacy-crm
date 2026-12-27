import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";
import { generateContent } from "@/lib/ai";
import { PostStatus } from "@prisma/client";

const schema = z.object({
  title: z.string().min(1),
  type: z.string().default("BLOG"),
  platform: z.string().optional(),
  body: z.string().min(1),
  status: z.nativeEnum(PostStatus).default("DRAFT"),
  scheduledAt: z.string().optional(),
});

export async function GET() {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const posts = await prisma.contentPost.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json({ posts });
}

export async function POST(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = schema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const post = await prisma.contentPost.create({
    data: { ...body.data, scheduledAt: body.data.scheduledAt ? new Date(body.data.scheduledAt) : null },
  });
  return NextResponse.json({ post }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const { id } = await req.json().catch(() => ({}));
  if (id) await prisma.contentPost.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

// AI content generation endpoint (OpenAI with template fallback)
export async function PUT(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = z.object({
    type: z.enum(["CAPTION", "BLOG", "AD_COPY", "COMMUNITY"]),
    topic: z.string().min(3),
    platform: z.string().optional(),
    save: z.boolean().optional(),
    title: z.string().optional(),
  }).safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const { content, ai } = await generateContent(body.data.type, body.data.topic, body.data.platform);
  let post = null;
  if (body.data.save) {
    post = await prisma.contentPost.create({
      data: {
        title: body.data.title || body.data.topic,
        type: body.data.type,
        platform: body.data.platform,
        body: content,
        status: "DRAFT",
      },
    });
  }
  return NextResponse.json({ content, ai, post });
}
