"use client";

import { useEffect, useState } from "react";
import { Plus, ShieldCheck, KeyRound, Webhook, Bell } from "lucide-react";
import { Card, Button, Modal, Field, Input, Select, Badge, Spinner } from "@/components/ui";

const PERMISSIONS = [
  ["View Dashboard & Reports", "All", "Owner, Manager", "Limited (own data)"],
  ["Manage Leads (all)", "Owner, Manager", "Owner, Manager", "—"],
  ["Manage Own Leads & Follow-ups", "Owner, Manager", "Owner, Manager", "Yes"],
  ["Assign / Reassign Leads", "Owner", "Yes", "—"],
  ["Convert Leads to Customers", "Owner, Manager", "Owner, Manager", "Assigned only"],
  ["Customer Records", "Owner, Manager", "Owner, Manager", "Linked only"],
  ["Marketing & SEO Studio", "Owner, Manager", "—", "—"],
  ["Products & Knowledge Base", "Owner, Manager", "Owner, Manager", "Read-only"],
  ["Inventory & Stock Alerts", "Owner, Manager", "Owner, Manager", "—"],
  ["Licences, SOPs & Compliance", "Owner", "Owner", "—"],
  ["Training Management", "Owner, Manager", "Owner, Manager", "Own modules"],
  ["Government Handling", "Owner, Manager", "—", "—"],
  ["User & Role Management", "Owner", "—", "—"],
  ["System Settings & Integrations", "Owner", "—", "—"],
];

export default function SettingsPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [role, setRole] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const r = await fetch("/api/users");
    const d = await r.json();
    setUsers(d.users || []);
    setLoading(false);
  }
  useEffect(() => {
    load();
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setRole(d.user?.role || ""));
  }, []);

  async function toggleActive(u: any) {
    await fetch(`/api/users/${u.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !u.active }) });
    load();
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="space-y-6">
      {/* Users & Roles */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2"><ShieldCheck size={18} className="text-brand-orange" /> Users & Roles</h3>
          {role === "OWNER" && <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Add User</Button>}
        </div>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
                <tr>{["Name", "Email", "Role", "Phone", "Status", "Leads", ""].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3 font-medium">{u.name}</td>
                    <td className="px-4 py-3 text-slate-500">{u.email}</td>
                    <td className="px-4 py-3"><Badge color={u.role === "OWNER" ? "stone" : u.role === "MANAGER" ? "blue" : "slate"}>{u.role}</Badge></td>
                    <td className="px-4 py-3 text-slate-500">{u.phone || "—"}</td>
                    <td className="px-4 py-3"><Badge color={u.active ? "green" : "red"}>{u.active ? "Active" : "Inactive"}</Badge></td>
                    <td className="px-4 py-3">{u._count?.assignedLeads || 0}</td>
                    <td className="px-4 py-3">
                      {role === "OWNER" && u.role !== "OWNER" && (
                        <button onClick={() => toggleActive(u)} className="text-xs text-brand-orange hover:text-[#EA580C] font-medium">{u.active ? "Deactivate" : "Activate"}</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Permissions matrix */}
      <Card className="p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2"><ShieldCheck size={18} className="text-brand-orange" /> Permissions Matrix</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
              <tr>{["Capability", "Owner", "Manager", "Employee"].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {PERMISSIONS.map(([cap, o, m, e]) => (
                <tr key={cap}>
                  <td className="px-4 py-2.5">{cap}</td>
                  <td className="px-4 py-2.5 text-xs">{o}</td>
                  <td className="px-4 py-2.5 text-xs">{m}</td>
                  <td className="px-4 py-2.5 text-xs">{e}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Integrations */}
        <Card className="p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><KeyRound size={18} className="text-brand-orange" /> Integrations</h3>
          <div className="space-y-4 text-sm">
            {[
              ["OpenAI API", process.env.NEXT_PUBLIC_OPENAI_SET ? "sk-••••••••••••••••" : "Not configured (template fallback)"],
              ["Meta / Facebook Lead Ads", "Webhook ready"],
              ["Instagram Lead Ads", "Webhook ready"],
              ["Google Ads", "Webhook ready"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between items-center rounded-lg bg-slate-50 dark:bg-slate-900/50 px-4 py-3">
                <span className="font-medium">{k}</span>
                <span className="text-xs text-slate-500 font-mono">{v}</span>
              </div>
            ))}
            <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 p-4">
              <p className="text-xs font-medium text-slate-500 mb-2 flex items-center gap-1.5"><Webhook size={13} /> Lead Webhook Endpoint</p>
              <code className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded break-all">POST {origin}/api/leads/webhook</code>
              <p className="text-xs text-slate-400 mt-2">Payload: {"{ name, phone, email?, source?, requirement? }"}</p>
            </div>
            <p className="text-xs text-slate-400">API keys are configured via environment variables (.env). See .env.example.</p>
          </div>
        </Card>

        {/* Notifications */}
        <Card className="p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Bell size={18} className="text-brand-orange" /> Notification & Alert Preferences</h3>
          <div className="space-y-3 text-sm">
            {[
              ["Low stock alerts", "Notified when batch qty ≤ reorder level", true],
              ["Expiry warnings (30/60/90d)", "Alerts for batches nearing expiry", true],
              ["Licence renewal reminders", "180-day advance notice for licences & permits", true],
              ["Pending follow-up reminders", "Daily digest of due follow-ups", true],
              ["New lead notifications", "Instant alert on webhook/manual leads", true],
            ].map(([label, desc, on]) => (
              <div key={label as string} className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-900/50 px-4 py-3">
                <div>
                  <p className="font-medium">{label}</p>
                  <p className="text-xs text-slate-500">{desc}</p>
                </div>
                <Badge color={on ? "green" : "slate"}>{on ? "On" : "Off"}</Badge>
              </div>
            ))}
            <p className="text-xs text-slate-400">Preferences are enforced server-side. Toggle persistence coming in a future update.</p>
          </div>
        </Card>
      </div>

      <AddUserModal open={addOpen} onClose={() => setAddOpen(false)} onSaved={() => { setAddOpen(false); load(); }} />
    </div>
  );
}

function AddUserModal({ open, onClose, onSaved }: any) {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "EMPLOYEE", phone: "" });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    onSaved();
    setForm({ name: "", email: "", password: "", role: "EMPLOYEE", phone: "" });
  }
  return (
    <Modal open={open} onClose={onClose} title="Add User">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Email"><Input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Phone"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Password"><Input required type="password" minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Role">
            <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              <option value="EMPLOYEE">Employee</option><option value="MANAGER">Manager</option><option value="OWNER">Owner</option>
            </Select>
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Create User</Button>
        </div>
      </form>
    </Modal>
  );
}
