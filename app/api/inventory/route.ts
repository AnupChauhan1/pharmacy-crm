import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

// Real-time inventory: batches with product info + computed alerts
export async function GET(req: NextRequest) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const filter = req.nextUrl.searchParams.get("filter"); // low | expiry | all

  const batches = await prisma.inventoryBatch.findMany({
    include: { product: { include: { brand: { select: { name: true } } } } },
    orderBy: { expiryDate: "asc" },
  });

  const now = Date.now();
  const day = 864e5;
  const enriched = batches.map((b) => {
    const daysToExpiry = Math.ceil((b.expiryDate.getTime() - now) / day);
    return {
      ...b,
      daysToExpiry,
      isLow: b.quantity <= b.reorderLevel,
      isExpired: daysToExpiry < 0,
      expiring30: daysToExpiry >= 0 && daysToExpiry <= 30,
      expiring60: daysToExpiry > 30 && daysToExpiry <= 60,
      expiring90: daysToExpiry > 60 && daysToExpiry <= 90,
    };
  });

  let result = enriched;
  if (filter === "low") result = enriched.filter((b) => b.isLow);
  else if (filter === "expiry") result = enriched.filter((b) => b.daysToExpiry <= 90);

  const bestSellers = await prisma.orderItem.groupBy({
    by: ["productId"],
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 5,
  });
  const bestSellerProducts = await prisma.product.findMany({
    where: { id: { in: bestSellers.map((b) => b.productId) } },
    select: { id: true, name: true },
  });
  const bestSelling = bestSellers.map((b) => ({
    ...b,
    product: bestSellerProducts.find((p) => p.id === b.productId),
  }));

  return NextResponse.json({ batches: result, bestSelling });
}

const batchSchema = z.object({
  productId: z.string().min(1),
  batchNo: z.string().min(1),
  expiryDate: z.string().min(1),
  quantity: z.number().int().min(0),
  mrp: z.number().min(0).default(0),
  cost: z.number().min(0).default(0),
  reorderLevel: z.number().int().min(0).default(10),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const body = batchSchema.safeParse(await req.json().catch(() => ({})));
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  const batch = await prisma.inventoryBatch.create({
    data: { ...body.data, expiryDate: new Date(body.data.expiryDate) },
  });
  return NextResponse.json({ batch }, { status: 201 });
}
