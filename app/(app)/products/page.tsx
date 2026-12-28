"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, Plus, BookOpen, AlertTriangle } from "lucide-react";
import { Card, Button, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Spinner } from "@/components/ui";

export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [role, setRole] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`/api/products${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    const d = await r.json();
    setProducts(d.products || []);
    setLoading(false);
  }, [q]);

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
  useEffect(() => {
    fetch("/api/brands").then((r) => r.json()).then((d) => setBrands(d.brands || [])).catch(() => {});
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setRole(d.user?.role || ""));
  }, []);

  const canManage = role === "OWNER" || role === "MANAGER";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px] relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search medicines, salts, uses..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        {canManage && <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Add Product</Button>}
      </div>

      {loading ? <div className="flex justify-center py-20"><Spinner /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {products.map((p) => {
            const totalQty = p.batches.reduce((s: number, b: any) => s + b.quantity, 0);
            const lowStock = p.batches.some((b: any) => b.quantity <= b.reorderLevel);
            return (
              <Card key={p.id} className="p-5 hover:shadow-md transition-shadow cursor-pointer" >
                <div onClick={() => setDetail(p)}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-brand-espresso">{p.name}</h3>
                      <p className="text-xs text-[#6E665F]">{p.brand?.name || "Generic"}</p>
                    </div>
                    <span className="font-semibold text-brand-espresso tabular-nums">₹{p.price}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-2 line-clamp-2"><span className="font-medium">Composition:</span> {p.composition || "—"}</p>
                  <div className="flex items-center gap-2 mt-3">
                    <Badge color={totalQty === 0 ? "red" : lowStock ? "amber" : "green"}>{totalQty} in stock</Badge>
                    <Badge color="slate">{p.batches.length} batch(es)</Badge>
                  </div>
                </div>
              </Card>
            );
          })}
          {products.length === 0 && <div className="col-span-full"><EmptyState message="No products found" /></div>}
        </div>
      )}

      {detail && <ProductDrawer product={detail} onClose={() => setDetail(null)} />}
      <ProductModal open={addOpen} brands={brands} onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} />
    </div>
  );
}

function ProductDrawer({ product, onClose }: any) {
  return (
    <Modal open onClose={onClose} title={product.name} wide>
      <div className="grid grid-cols-2 gap-4 text-sm mb-5">
        <div><p className="text-slate-500 text-xs">Brand</p><p className="font-medium">{product.brand?.name || "Generic"}</p></div>
        <div><p className="text-slate-500 text-xs">Price (MRP)</p><p className="font-semibold text-brand-espresso tabular-nums">₹{product.price}</p></div>
        <div className="col-span-2"><p className="text-slate-500 text-xs">Composition / Salt</p><p>{product.composition || "—"}</p></div>
        <div className="col-span-2"><p className="text-slate-500 text-xs">Uses / Indications</p><p>{product.uses || "—"}</p></div>
        <div><p className="text-slate-500 text-xs">Dosage</p><p>{product.dosage || "—"}</p></div>
        <div><p className="text-slate-500 text-xs">Side Effects</p><p>{product.sideEffects || "—"}</p></div>
      </div>
      <h4 className="font-semibold text-sm mb-2 flex items-center gap-2"><BookOpen size={15} /> Stock Batches</h4>
      <div className="space-y-2 max-h-52 overflow-y-auto">
        {product.batches.map((b: any) => {
          const days = Math.ceil((new Date(b.expiryDate).getTime() - Date.now()) / 864e5);
          return (
            <div key={b.id} className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-sm">
              <div>
                <p className="font-medium">Batch {b.batchNo}</p>
                <p className="text-xs text-slate-500">Exp: {new Date(b.expiryDate).toLocaleDateString("en-IN")} ({days}d){days <= 90 && days >= 0 && <span className="text-amber-600 font-medium"> · expiring soon</span>}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold">{b.quantity} units</p>
                <p className="text-xs text-slate-400">MRP ₹{b.mrp} · Cost ₹{b.cost}</p>
              </div>
            </div>
          );
        })}
        {product.batches.length === 0 && <p className="text-sm text-slate-400">No batches</p>}
      </div>
    </Modal>
  );
}

function ProductModal({ open, brands, onClose, onSaved }: any) {
  const [form, setForm] = useState({ name: "", composition: "", uses: "", dosage: "", sideEffects: "", price: 0, brandId: "" });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, brandId: form.brandId || null }) });
    onSaved();
    setForm({ name: "", composition: "", uses: "", dosage: "", sideEffects: "", price: 0, brandId: "" });
  }
  return (
    <Modal open={open} onClose={onClose} title="Add Product" wide>
      <form onSubmit={submit} className="grid grid-cols-2 gap-4">
        <Field label="Product Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="col-span-2" /></Field>
        <Field label="Composition / Salt"><Input value={form.composition} onChange={(e) => setForm({ ...form, composition: e.target.value })} /></Field>
        <Field label="Brand">
          <Select value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })}>
            <option value="">Generic / Unbranded</option>
            {brands.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </Select>
        </Field>
        <Field label="Price (₹)"><Input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: +e.target.value })} /></Field>
        <Field label="Dosage"><Input value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} /></Field>
        <Field label="Uses / Indications"><Input value={form.uses} onChange={(e) => setForm({ ...form, uses: e.target.value })} className="col-span-2" /></Field>
        <Field label="Side Effects"><Input value={form.sideEffects} onChange={(e) => setForm({ ...form, sideEffects: e.target.value })} className="col-span-2" /></Field>
        <div className="col-span-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Add Product</Button>
        </div>
      </form>
    </Modal>
  );
}
