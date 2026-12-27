import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/rbac";

// CSV export: sales report / leads report
export async function GET(req: NextRequest) {
  const auth = await requireRole("MANAGER");
  if ("error" in auth) return auth.error;
  const type = req.nextUrl.searchParams.get("type") || "sales";

  let csv = "";
  if (type === "sales") {
    const orders = await prisma.order.findMany({
      include: { customer: { select: { name: true, phone: true } }, items: { include: { product: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    csv = "OrderId,Date,Customer,Phone,Items,Total\n";
    for (const o of orders) {
      csv += `${o.id},${o.createdAt.toISOString().slice(0, 10)},${o.customer.name},${o.customer.phone},"${o.items.map((i) => `${i.product.name} x${i.quantity}`).join("; ")}",${o.total}\n`;
    }
  } else if (type === "leads") {
    const leads = await prisma.lead.findMany({
      include: { assignedTo: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });
    csv = "LeadId,Date,Name,Phone,Email,Source,Stage,AssignedTo,Quote\n";
    for (const l of leads) {
      csv += `${l.id},${l.createdAt.toISOString().slice(0, 10)},${l.name},${l.phone},${l.email || ""},${l.source},${l.stage},${l.assignedTo?.name || "Unassigned"},${l.quoteAmount || 0}\n`;
    }
  } else if (type === "inventory") {
    const batches = await prisma.inventoryBatch.findMany({ include: { product: true } });
    csv = "Product,Batch,Expiry,Qty,MRP,Cost\n";
    for (const b of batches) {
      csv += `${b.product.name},${b.batchNo},${b.expiryDate.toISOString().slice(0, 10)},${b.quantity},${b.mrp},${b.cost}\n`;
    }
  }

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${type}-report.csv"`,
    },
  });
}
