"use client";

import { useEffect, useState } from "react";
import { Plus, FileText, AlertTriangle } from "lucide-react";
import { Card, Button, Modal, Field, Input, Select, Badge, EmptyState, Spinner } from "@/components/ui";

const TYPE_LABELS: Record<string, string> = { DRUG_LICENCE: "Drug Licence", GST: "GST", PERMIT: "Permit", REGISTRATION: "Registration", SOP: "SOP", OTHER: "Other" };

export default function CompliancePage() {
  const [licences, setLicences] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  async function load() {
    setLoading(true);
    const r = await fetch("/api/licences");
    setLicences((await r.json()).licences || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  const expiring = licences.filter((l) => l.daysToExpiry !== null && l.daysToExpiry <= 90 && l.daysToExpiry >= 0);
  const expired = licences.filter((l) => l.daysToExpiry !== null && l.daysToExpiry < 0);

  return (
    <div className="space-y-4">
      {(expiring.length > 0 || expired.length > 0) && (
        <Card className="p-4 border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-medium text-sm">
            <AlertTriangle size={16} />
            {expired.length > 0 && <span>{expired.length} expired · </span>}
            {expiring.length > 0 && <span>{expiring.length} licence(s)/permit(s) expiring within 90 days</span>}
          </div>
        </Card>
      )}

      <div className="flex justify-end">
        <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Add Licence / SOP</Button>
      </div>

      {loading ? <div className="flex justify-center py-20"><Spinner /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {licences.map((l) => {
            const d = l.daysToExpiry;
            const color = d === null ? "slate" : d < 0 ? "red" : d <= 90 ? "amber" : "green";
            return (
              <Card key={l.id} className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-sm">{l.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{TYPE_LABELS[l.type] || l.type} · {l.licenceNo || "—"}</p>
                  </div>
                  <Badge color={color}>{d === null ? "No expiry" : d < 0 ? `Expired ${-d}d` : `${d}d left`}</Badge>
                </div>
                <div className="mt-3 text-xs text-slate-500 space-y-1">
                  {l.authority && <p>Authority: {l.authority}</p>}
                  {l.issueDate && <p>Issued: {new Date(l.issueDate).toLocaleDateString("en-IN")}</p>}
                  {l.expiryDate && <p>Expires: {new Date(l.expiryDate).toLocaleDateString("en-IN")}</p>}
                </div>
                {l.documentUrl && (
                  <a href={l.documentUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-orange hover:text-[#EA580C]">
                    <FileText size={13} /> View document
                  </a>
                )}
              </Card>
            );
          })}
          {licences.length === 0 && <div className="col-span-full"><EmptyState message="No licences or SOPs" /></div>}
        </div>
      )}
      <LicenceModal open={addOpen} onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} />
    </div>
  );
}

function LicenceModal({ open, onClose, onSaved }: any) {
  const [form, setForm] = useState({ title: "", type: "DRUG_LICENCE", licenceNo: "", authority: "", issueDate: "", expiryDate: "", documentUrl: "" });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/licences", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    onSaved();
    setForm({ title: "", type: "DRUG_LICENCE", licenceNo: "", authority: "", issueDate: "", expiryDate: "", documentUrl: "" });
  }
  return (
    <Modal open={open} onClose={onClose} title="Add Licence / Permit / SOP">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Title"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Drug Licence - Retail" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Field>
          <Field label="Licence/Doc No."><Input value={form.licenceNo} onChange={(e) => setForm({ ...form, licenceNo: e.target.value })} /></Field>
        </div>
        <Field label="Authority"><Input value={form.authority} onChange={(e) => setForm({ ...form, authority: e.target.value })} placeholder="e.g. FDA Maharashtra" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Issue Date"><Input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} /></Field>
          <Field label="Expiry Date"><Input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} /></Field>
        </div>
        <Field label="Document URL"><Input value={form.documentUrl} onChange={(e) => setForm({ ...form, documentUrl: e.target.value })} placeholder="https://..." /></Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  );
}
