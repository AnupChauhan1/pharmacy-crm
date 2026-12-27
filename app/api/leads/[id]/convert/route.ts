import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

// Convert a lead into a Customer (auto-creates customer record)
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const auth = await requireRole("EMPLOYEE");
  if ("error" in auth) return auth.error;
  const lead = await prisma.lead.findUnique({ where: { id: params.id } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (lead.stage === "CONVERTED") {
    return NextResponse.json({ error: "Already converted" }, { status: 400 });
  }
  if (auth.user.role === "EMPLOYEE" && lead.assignedToId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const customer = await prisma.customer.upsert({
    where: { id: `cust-${lead.phone.replace(/\D/g, "")}` },
    update: {},
    create: {
      id: `cust-${lead.phone.replace(/\D/g, "")}`,
      name: lead.name,
      phone: lead.phone,
      email: lead.email,
      source: `LEAD_${lead.source}`,
      ownerId: lead.assignedToId,
    },
  }).catch(async () => {
    // fallback if id collision rules differ - create with cuid
    return prisma.customer.create({
      data: {
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        source: `LEAD_${lead.source}`,
        ownerId: lead.assignedToId,
      },
    });
  });

  const updated = await prisma.lead.update({
    where: { id: params.id },
    data: { stage: "CONVERTED", customerId: customer.id },
  });
  await prisma.activityLog.create({
    data: { userId: auth.user.id, action: "LEAD_CONVERTED", entity: "Customer", entityId: customer.id, detail: `${lead.name} converted to customer` },
  });
  return NextResponse.json({ lead: updated, customer });
}
