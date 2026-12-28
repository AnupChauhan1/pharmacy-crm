"use client";

import { useEffect, useState, useCallback } from "react";
import { Search, Plus, Phone, Mail, MapPin, X } from "lucide-react";
import { Card, Button, Modal, Field, Input, Textarea, Badge, EmptyState, Spinner } from "@/components/ui";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [role, setRole] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetch(`/api/customers${q ? `?q=${encodeURIComponent(q)}` : ""}`);
    const d = await r.json();
    setCustomers(d.customers || []);
    setLoading(false);
  }, [q]);

  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);
  useEffect(() => { fetch("/api/auth/me").then((r) => r.json()).then((d) => setRole(d.user?.role || "")); }, []);

  const canManage = role === "OWNER" || role === "MANAGER";

  async function openDetail(id: string) {
    const r = await fetch(`/api/customers/${id}`);
    setDetail((await r.json()).customer);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[200px] relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search customers..." value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        {canManage && <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Add Customer</Button>}
      </div>

      {loading ? <div className="flex justify-center py-20"><Spinner /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {customers.map((c) => (
            <Card key={c.id} className="p-5 hover:shadow-md transition-shadow cursor-pointer" >
              <div onClick={() => openDetail(c.id)}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-brand-peach text-brand-orange flex items-center justify-center text-sm font-bold shrink-0">
                      {c.name.split(" ").map((w: string) => w[0]).slice(0, 2).join("")}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-brand-espresso truncate">{c.name}</h3>
                      <p className="text-xs text-[#6E665F] mt-0.5">{c.source?.replace(/_/g, " ") || "Customer"}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#F5F2EE] text-[#4A433E] px-2.5 py-1 text-[11px] font-medium tabular-nums">{c._count.orders} orders</span>
                </div>
                <div className="mt-3 space-y-1.5 text-sm text-slate-600">
                  <p className="flex items-center gap-2"><Phone size={13} className="text-slate-400" />{c.phone}</p>
                  {c.email && <p className="flex items-center gap-2"><Mail size={13} className="text-slate-400" />{c.email}</p>}
                  {c.address && <p className="flex items-center gap-2"><MapPin size={13} className="text-slate-400" />{c.address}</p>}
                </div>
                <div className="mt-3 pt-3 border-t border-brand-line">
                  <p className="text-xs text-slate-400">Handled by {c.owner?.name || "Unassigned"} · {c._count.leads} lead(s) linked</p>
                </div>
              </div>
            </Card>
          ))}
          {customers.length === 0 && <div className="col-span-full"><EmptyState message="No customers found" /></div>}
        </div>
      )}

      <AddCustomerModal open={addOpen} onClose={() => setAddOpen(false)} onSaved={load} />
      {detail && <CustomerDrawer customer={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function AddCustomerModal({ open, onClose, onSaved }: any) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/customers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    onSaved(); onClose();
    setForm({ name: "", phone: "", email: "", address: "" });
  }
  return (
    <Modal open={open} onClose={onClose} title="Add Customer">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone"><Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        </div>
        <Field label="Address"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Add</Button>
        </div>
      </form>
    </Modal>
  );
}

function CustomerDrawer({ customer, onClose }: any) {
  return (
    <Modal open onClose={onClose} title={customer.name} wide>
      <button onClick={onClose} className="absolute top-4 right-14 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"><X size={16} /></button>
      <div className="grid grid-cols-2 gap-3 text-sm mb-5">
        <p><span className="text-slate-500">Phone:</span> {customer.phone}</p>
        <p><span className="text-slate-500">Email:</span> {customer.email || "—"}</p>
        <p className="col-span-2"><span className="text-slate-500">Address:</span> {customer.address || "—"}</p>
        <p><span className="text-slate-500">Source:</span> {customer.source?.replace(/_/g, " ")}</p>
        <p><span className="text-slate-500">Owner:</span> {customer.owner?.name || "—"}</p>
      </div>

      <h4 className="font-semibold text-sm mb-2">Purchase History</h4>
      <div className="space-y-2 mb-5 max-h-56 overflow-y-auto">
        {customer.orders.map((o: any) => (
          <div key={o.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">{new Date(o.createdAt).toLocaleDateString("en-IN")} · {o.status}</span>
              <span className="font-semibold">₹{o.total.toLocaleString("en-IN")}</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">{o.items.map((i: any) => `${i.product.name} x${i.quantity}`).join(", ")}</p>
          </div>
        ))}
        {customer.orders.length === 0 && <p className="text-sm text-slate-400">No orders yet</p>}
      </div>

      <h4 className="font-semibold text-sm mb-2">Linked Leads</h4>
      <div className="space-y-2">
        {customer.leads.map((l: any) => (
          <div key={l.id} className="flex justify-between items-center rounded-lg bg-slate-50 dark:bg-slate-900/50 px-3 py-2 text-sm">
            <span>{l.name}</span>
            <Badge color="blue">{l.stage}</Badge>
          </div>
        ))}
        {customer.leads.length === 0 && <p className="text-sm text-slate-400">No linked leads</p>}
      </div>
    </Modal>
  );
}
