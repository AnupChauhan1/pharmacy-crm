"use client";

import { useEffect, useState } from "react";
import { Plus, Phone, Mail, Globe, FileText } from "lucide-react";
import { Card, Button, Modal, Field, Input, Badge, EmptyState, Spinner } from "@/components/ui";

export default function BrandsPage() {
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [detail, setDetail] = useState<any>(null);

  async function load() {
    setLoading(true);
    const r = await fetch("/api/brands");
    setBrands((await r.json()).brands || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Add Brand</Button>
      </div>
      {loading ? <div className="flex justify-center py-20"><Spinner /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {brands.map((b) => (
            <Card key={b.id} className="p-5 hover:shadow-md transition-shadow cursor-pointer" >
              <div onClick={async () => { const r = await fetch(`/api/brands/${b.id}`); setDetail((await r.json()).brand); }}>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold">{b.name}</h3>
                    <p className="text-xs text-slate-500">{b.manufacturer}</p>
                  </div>
                  <Badge color="stone">{b._count.products} products</Badge>
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
                  {b.contactName && <p>{b.contactName}</p>}
                  {b.contactPhone && <p className="flex items-center gap-2"><Phone size={13} className="text-slate-400" />{b.contactPhone}</p>}
                  {b.contactEmail && <p className="flex items-center gap-2"><Mail size={13} className="text-slate-400" />{b.contactEmail}</p>}
                  {b.website && <p className="flex items-center gap-2 text-brand-orange"><Globe size={13} />{b.website}</p>}
                </div>
                {b._count.docs > 0 && <p className="text-xs text-slate-400 mt-3 flex items-center gap-1"><FileText size={12} />{b._count.docs} document(s)</p>}
              </div>
            </Card>
          ))}
          {brands.length === 0 && <div className="col-span-full"><EmptyState message="No brands" /></div>}
        </div>
      )}
      {detail && <BrandDrawer brand={detail} onClose={() => setDetail(null)} />}
      <BrandModal open={addOpen} onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} />
    </div>
  );
}

function BrandDrawer({ brand, onClose }: any) {
  return (
    <Modal open onClose={onClose} title={brand.name} wide>
      <div className="grid grid-cols-2 gap-4 text-sm mb-5">
        <div><p className="text-slate-500 text-xs">Manufacturer</p><p>{brand.manufacturer || "—"}</p></div>
        <div><p className="text-slate-500 text-xs">Contact Person</p><p>{brand.contactName || "—"}</p></div>
        <div><p className="text-slate-500 text-xs">Phone</p><p>{brand.contactPhone || "—"}</p></div>
        <div><p className="text-slate-500 text-xs">Email</p><p>{brand.contactEmail || "—"}</p></div>
        <div className="col-span-2"><p className="text-slate-500 text-xs">Website</p><p>{brand.website || "—"}</p></div>
      </div>
      <h4 className="font-semibold text-sm mb-2">Products ({brand.products.length})</h4>
      <div className="flex flex-wrap gap-2 mb-5 max-h-40 overflow-y-auto">
        {brand.products.map((p: any) => <Badge key={p.id} color="slate">{p.name} · ₹{p.price}</Badge>)}
      </div>
      <h4 className="font-semibold text-sm mb-2">Documents / Certificates</h4>
      <div className="space-y-2">
        {brand.docs.map((d: any) => (
          <a key={d.id} href={d.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-brand-orange hover:text-[#EA580C]">
            <FileText size={14} /> {d.title}
          </a>
        ))}
        {brand.docs.length === 0 && <p className="text-sm text-slate-400">No documents uploaded</p>}
      </div>
    </Modal>
  );
}

function BrandModal({ open, onClose, onSaved }: any) {
  const [form, setForm] = useState({ name: "", manufacturer: "", contactName: "", contactPhone: "", contactEmail: "", website: "" });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/brands", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    onSaved();
    setForm({ name: "", manufacturer: "", contactName: "", contactPhone: "", contactEmail: "", website: "" });
  }
  return (
    <Modal open={open} onClose={onClose} title="Add Brand / Manufacturer">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Brand Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Manufacturer"><Input value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contact Person"><Input value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} /></Field>
          <Field label="Phone"><Input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Email"><Input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></Field>
          <Field label="Website"><Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Add Brand</Button>
        </div>
      </form>
    </Modal>
  );
}
