"use client";

import { useEffect, useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { Card, Button, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Spinner } from "@/components/ui";

const STATUS_COLORS: Record<string, string> = { OPEN: "amber", UNDER_REVIEW: "blue", RESOLVED: "green", SCHEDULED: "slate", CANCELLED: "red" };

export default function GovernmentPage() {
  const [inspections, setInspections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  async function load() {
    setLoading(true);
    const r = await fetch("/api/government");
    setInspections((await r.json()).inspections || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const open = inspections.filter((i) => i.status === "OPEN" || i.status === "UNDER_REVIEW");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{open.length} open / under-review matter(s) · {inspections.length} total records</p>
        <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Log Inspection / Notice</Button>
      </div>

      {loading ? <div className="flex justify-center py-20"><Spinner /></div> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
                <tr>{["Inspector / Authority", "Department", "Date", "Status", "Notes", ""].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {inspections.map((i) => (
                  <tr key={i.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium flex items-center gap-2"><ShieldCheck size={14} className="text-brand-orange" />{i.inspector}</p>
                      <p className="text-xs text-slate-500">{i.designation}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{i.department || "—"}</td>
                    <td className="px-4 py-3">{i.scheduledAt ? new Date(i.scheduledAt).toLocaleDateString("en-IN") : "—"}</td>
                    <td className="px-4 py-3"><Badge color={STATUS_COLORS[i.status] || "slate"}>{i.status.replace(/_/g, " ")}</Badge></td>
                    <td className="px-4 py-3 text-xs text-slate-500 max-w-[220px] truncate">{i.notes || "—"}</td>
                    <td className="px-4 py-3">
                      <select
                        className="text-xs rounded-lg border border-brand-line bg-white px-2 py-1 text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-orange/25 focus:border-brand-orange"
                        value={i.status}
                        onChange={async (e) => {
                          await fetch("/api/government", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: i.id, status: e.target.value }) });
                          load();
                        }}
                      >
                        {["OPEN", "UNDER_REVIEW", "RESOLVED", "SCHEDULED", "CANCELLED"].map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {inspections.length === 0 && <EmptyState message="No inspection records" />}
          </div>
        </Card>
      )}
      <InspectionModal open={addOpen} onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} />
    </div>
  );
}

function InspectionModal({ open, onClose, onSaved }: any) {
  const [form, setForm] = useState({ inspector: "", designation: "", department: "", scheduledAt: "", notes: "" });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/government", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, scheduledAt: form.scheduledAt || undefined }) });
    onSaved();
    setForm({ inspector: "", designation: "", department: "", scheduledAt: "", notes: "" });
  }
  return (
    <Modal open={open} onClose={onClose} title="Log Government Inspection / Notice">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Inspector Name"><Input required value={form.inspector} onChange={(e) => setForm({ ...form, inspector: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Designation"><Input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="Drug Inspector" /></Field>
          <Field label="Department"><Input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} placeholder="FDA / BMC" /></Field>
        </div>
        <Field label="Date"><Input type="date" value={form.scheduledAt} onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })} /></Field>
        <Field label="Notes"><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  );
}
