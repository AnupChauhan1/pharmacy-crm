"use client";

import { useEffect, useState, useCallback } from "react";
import { AlertTriangle, Plus, Trophy } from "lucide-react";
import { Card, Button, Modal, Field, Input, Select, Badge, EmptyState, Spinner } from "@/components/ui";

const EXPIRY_COLORS = (days: number) => days < 0 ? "red" : days <= 30 ? "red" : days <= 60 ? "amber" : days <= 90 ? "amber" : "green";

export default function InventoryPage() {
  const [data, setData] = useState<any>(null);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<any[]>([]);
  const [addOpen, setAddOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`/api/inventory?filter=${filter}`);
    setData(await r.json());
    setLoading(false);
  }, [filter]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { fetch("/api/products").then((r) => r.json()).then((d) => setProducts(d.products || [])); }, []);

  const batches = data?.batches || [];
  const lowCount = batches.filter((b: any) => b.isLow).length;
  const expCount = batches.filter((b: any) => b.daysToExpiry <= 90 && !b.isExpired).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { t: "Total Batches", v: batches.length, accent: "text-brand-espresso" },
          { t: "Low Stock", v: lowCount, accent: "text-rose-600" },
          { t: "Expiring ≤90d", v: expCount, accent: "text-amber-600" },
          { t: "Expired", v: batches.filter((b: any) => b.isExpired).length, accent: "text-red-600" },
        ].map((k) => (
          <div key={k.t} className="bg-white rounded-2xl border border-brand-line shadow-[0_2px_12px_rgba(30,25,22,0.04)] px-5 py-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[#6E665F]">{k.t}</p>
            <p className={`mt-1.5 text-[26px] leading-8 font-bold tracking-tight tabular-nums ${k.accent}`}>{k.v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex gap-1.5">
          {[["all", "All Stock"], ["low", "Low Stock"], ["expiry", "Expiry Alerts"]].map(([f, l]) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${filter === f ? "bg-brand-espresso text-white" : "bg-white border border-brand-line text-[#57504B] hover:bg-brand-peach hover:text-brand-orange"}`}>{l}</button>
          ))}
        </div>
        <div className="flex-1" />
        <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Add Batch</Button>
      </div>

      {loading ? <div className="flex justify-center py-20"><Spinner /></div> : (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <Card className="xl:col-span-2 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
                  <tr>{["Product", "Batch", "Expiry", "Qty", "MRP", "Status"].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {batches.map((b: any) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium">{b.product.name}</p>
                        <p className="text-xs text-slate-400">{b.product.brand?.name}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{b.batchNo}</td>
                      <td className="px-4 py-3">
                        {new Date(b.expiryDate).toLocaleDateString("en-IN")}
                        <p className={`text-xs font-medium ${b.daysToExpiry < 0 ? "text-red-500" : b.daysToExpiry <= 90 ? "text-amber-600" : "text-slate-400"}`}>
                          {b.daysToExpiry < 0 ? `Expired ${-b.daysToExpiry}d ago` : `${b.daysToExpiry} days left`}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={b.isLow ? "text-red-600 font-bold" : "font-semibold"}>{b.quantity}</span>
                        <span className="text-xs text-slate-400"> / reorder {b.reorderLevel}</span>
                      </td>
                      <td className="px-4 py-3">₹{b.mrp}</td>
                      <td className="px-4 py-3 space-x-1">
                        {b.isExpired && <Badge color="red">Expired</Badge>}
                        {b.expiring30 && <Badge color="red">≤30d</Badge>}
                        {b.expiring60 && <Badge color="amber">≤60d</Badge>}
                        {b.expiring90 && !b.expiring60 && <Badge color="amber">≤90d</Badge>}
                        {b.isLow && <Badge color="amber"><AlertTriangle size={10} className="mr-1" />Low</Badge>}
                        {!b.isExpired && !b.expiring90 && !b.isLow && <Badge color="green">OK</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {batches.length === 0 && <EmptyState message="No stock records" />}
            </div>
          </Card>

          {/* Best sellers */}
          <Card className="p-5">
            <h3 className="font-semibold mb-4 flex items-center gap-2"><Trophy size={17} className="text-amber-500" /> Best Selling Products</h3>
            <div className="space-y-3">
              {(data?.bestSelling || []).map((b: any, i: number) => (
                <div key={b.productId} className="flex items-center gap-3">
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? "bg-brand-peach text-brand-orange" : "bg-[#F5F2EE] text-[#4A433E]"}`}>{i + 1}</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium">{b.product?.name || b.productId}</p>
                    <p className="text-xs text-slate-400">{b._sum.quantity} units sold</p>
                  </div>
                </div>
              ))}
              {(data?.bestSelling || []).length === 0 && <p className="text-sm text-slate-400">No sales data yet</p>}
            </div>
          </Card>
        </div>
      )}

      <BatchModal open={addOpen} products={products} onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} />
    </div>
  );
}

function BatchModal({ open, products, onClose, onSaved }: any) {
  const [form, setForm] = useState({ productId: "", batchNo: "", expiryDate: "", quantity: 0, mrp: 0, cost: 0, reorderLevel: 10 });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/inventory", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    onSaved();
    setForm({ productId: "", batchNo: "", expiryDate: "", quantity: 0, mrp: 0, cost: 0, reorderLevel: 10 });
  }
  return (
    <Modal open={open} onClose={onClose} title="Add Inventory Batch">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Product">
          <Select required value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}>
            <option value="">Select product...</option>
            {products.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Batch Number"><Input required value={form.batchNo} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} /></Field>
          <Field label="Expiry Date"><Input required type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} /></Field>
          <Field label="Quantity"><Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: +e.target.value })} /></Field>
          <Field label="Reorder Level"><Input type="number" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: +e.target.value })} /></Field>
          <Field label="MRP (₹)"><Input type="number" step="0.01" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: +e.target.value })} /></Field>
          <Field label="Cost (₹)"><Input type="number" step="0.01" value={form.cost} onChange={(e) => setForm({ ...form, cost: +e.target.value })} /></Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Add Batch</Button>
        </div>
      </form>
    </Modal>
  );
}
