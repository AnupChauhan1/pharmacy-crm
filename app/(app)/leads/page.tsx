"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Plus, Search, LayoutGrid, List, Phone, MessageCircle, Mail, StickyNote,
  Bell, UserPlus, UserCheck, Trash2, ChevronDown, Filter,
} from "lucide-react";
import { Card, Button, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Spinner } from "@/components/ui";

const STAGES = [
  { id: "NEW", label: "New Lead", color: "bg-stone-400" },
  { id: "ASSIGNED", label: "Assigned", color: "bg-sky-500" },
  { id: "CONTACTED", label: "Contacted", color: "bg-brand-orange" },
  { id: "FOLLOW_UP", label: "Follow-up", color: "bg-amber-500" },
  { id: "NEGOTIATION", label: "Negotiation", color: "bg-orange-600" },
  { id: "CONVERTED", label: "Converted", color: "bg-emerald-500" },
];
const SOURCES = ["FACEBOOK", "INSTAGRAM", "GOOGLE_ADS", "WEBSITE", "MANUAL"];
const SOURCE_COLORS: Record<string, string> = { FACEBOOK: "stone", INSTAGRAM: "stone", GOOGLE_ADS: "stone", WEBSITE: "stone", MANUAL: "stone" };

export default function LeadsPage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [view, setView] = useState<"kanban" | "list">("kanban");
  const [tab, setTab] = useState<"pipeline" | "followups">("pipeline");
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState("");
  const [myId, setMyId] = useState("");
  const [employees, setEmployees] = useState<any[]>([]);
  const [filters, setFilters] = useState({ q: "", source: "", stage: "", assignee: "" });
  const [addOpen, setAddOpen] = useState(false);
  const [detail, setDetail] = useState<any>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [fuOpen, setFuOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [activeLead, setActiveLead] = useState<any>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    const [lRes, meRes] = await Promise.all([fetch(`/api/leads?${params}`), fetch("/api/auth/me")]);
    const lData = await lRes.json();
    const me = await meRes.json();
    setLeads(lData.leads || []);
    setRole(me.user?.role || "");
    setMyId(me.user?.id || "");
    setLoading(false);
  }, [filters]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (role === "OWNER" || role === "MANAGER") {
      fetch("/api/users").then((r) => r.json()).then((d) => setEmployees((d.users || []).filter((u: any) => u.role === "EMPLOYEE"))).catch(() => {});
    }
  }, [role]);

  async function loadFollowUps() {
    const r = await fetch("/api/leads/followups?status=PENDING");
    const d = await r.json();
    setFollowUps(d.followUps || []);
  }
  useEffect(() => { if (tab === "followups") loadFollowUps(); }, [tab]);

  async function moveStage(lead: any, stage: string) {
    await fetch(`/api/leads/${lead.id}/stage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stage }) });
    load();
    if (detailOpen) openDetail(lead.id);
  }

  async function openDetail(id: string) {
    const r = await fetch(`/api/leads/${id}`);
    const d = await r.json();
    setDetail(d.lead);
    setDetailOpen(true);
  }

  async function apiCall(url: string, body?: any, method = "POST") {
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    load();
    if (detailOpen && detail) openDetail(detail.id);
  }

  async function convertLead(lead: any) {
    if (!confirm(`Convert ${lead.name} into a customer?`)) return;
    await apiCall(`/api/leads/${lead.id}/convert`);
  }

  const canManage = role === "OWNER" || role === "MANAGER";

  return (
    <div className="space-y-4">
      {/* Header controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex rounded-xl border border-brand-line bg-white overflow-hidden">
          {(["pipeline", "followups"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium transition-colors ${tab === t ? "bg-brand-espresso text-white" : "text-[#57504B] hover:bg-brand-peach hover:text-brand-orange"}`}>
              {t === "pipeline" ? "Pipeline" : `Follow-ups${followUps.length ? ` (${followUps.length})` : ""}`}
            </button>
          ))}
        </div>
        {tab === "pipeline" && (
          <>
            <div className="flex-1 min-w-[200px] relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <Input placeholder="Search name, phone, email..." value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} className="pl-9" />
            </div>
            <Select value={filters.source} onChange={(e) => setFilters({ ...filters, source: e.target.value })} className="w-auto min-w-[140px]">
              <option value="">All Sources</option>
              {SOURCES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
            </Select>
            <Select value={filters.stage} onChange={(e) => setFilters({ ...filters, stage: e.target.value })} className="w-auto min-w-[140px]">
              <option value="">All Stages</option>
              {STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </Select>
            {canManage && (
              <Select value={filters.assignee} onChange={(e) => setFilters({ ...filters, assignee: e.target.value })} className="w-auto min-w-[140px]">
                <option value="">All Assignees</option>
                <option value="unassigned">Unassigned</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </Select>
            )}
            <div className="flex rounded-xl border border-brand-line bg-white overflow-hidden">
              <button onClick={() => setView("kanban")} className={`p-2 transition-colors ${view === "kanban" ? "bg-brand-espresso text-white" : "text-slate-500 hover:bg-brand-peach hover:text-brand-orange"}`}><LayoutGrid size={16} /></button>
              <button onClick={() => setView("list")} className={`p-2 transition-colors ${view === "list" ? "bg-brand-espresso text-white" : "text-slate-500 hover:bg-brand-peach hover:text-brand-orange"}`}><List size={16} /></button>
            </div>
            <Button onClick={() => setAddOpen(true)} className="ml-auto"><Plus size={16} /> Add Lead</Button>
          </>
        )}
      </div>

      {loading ? <div className="flex justify-center py-20"><Spinner /></div> : tab === "pipeline" ? (
        view === "kanban" ? <Kanban leads={leads} stages={STAGES} onOpen={openDetail} onMove={moveStage} onConvert={convertLead} onAction={(l: any, a: string) => { setActiveLead(l); if (a === "note") setNoteOpen(true); if (a === "fu") setFuOpen(true); if (a === "reassign") setReassignOpen(true); }} canManage={canManage} />
          : <LeadTable leads={leads} onOpen={openDetail} onConvert={convertLead} canManage={canManage} />
      ) : (
        <FollowUpList followUps={followUps} reload={loadFollowUps} />
      )}

      <AddLeadModal open={addOpen} onClose={() => setAddOpen(false)} onSaved={load} />
      <LeadDetailModal lead={detail} open={detailOpen} onClose={() => setDetailOpen(false)} onAction={(a: string) => { const l = detail; setDetailOpen(false); setActiveLead(l); if (a === "note") setNoteOpen(true); if (a === "fu") setFuOpen(true); if (a === "reassign") setReassignOpen(true); }} onConvert={convertLead} canManage={canManage} employees={employees} onAssign={async (uid: string) => { await apiCall(`/api/leads/${detail?.id}/assign`, { userId: uid }); }} reload={load} />
      <FollowUpModal open={fuOpen} lead={activeLead} employees={employees} onClose={() => setFuOpen(false)} onSaved={() => { setFuOpen(false); load(); loadFollowUps(); }} />
      <NoteModal open={noteOpen} lead={activeLead} onClose={() => setNoteOpen(false)} onSaved={() => { setNoteOpen(false); if (detail) openDetail(detail.id); load(); }} />
      <ReassignModal open={reassignOpen} lead={activeLead} employees={employees} onClose={() => setReassignOpen(false)} onSaved={() => { setReassignOpen(false); load(); if (detail) openDetail(detail.id); }} />
    </div>
  );
}

/* ---------- Kanban ---------- */
function Kanban({ leads, stages, onOpen, onMove, onConvert, onAction, canManage }: any) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-4 -mx-1 px-1 snap-x snap-mandatory">
      {stages.map((s: any) => {
        const items = leads.filter((l: any) => l.stage === s.id);
        return (
          <div key={s.id} className="w-72 shrink-0 snap-start">
            <div className="flex items-center gap-2 mb-3 px-1">
              <span className={`w-2.5 h-2.5 rounded-full ${s.color}`} />
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{s.label}</h3>
              <span className="text-xs text-slate-400">({items.length})</span>
            </div>
            <div className="space-y-3 min-h-[120px]">
              {items.map((l: any) => (
                <LeadCard key={l.id} lead={l} onOpen={onOpen} onMove={onMove} onConvert={onConvert} onAction={onAction} canManage={canManage} />
              ))}
              {items.length === 0 && <div className="rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-800 h-20" />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function LeadCard({ lead, onOpen, onMove, onConvert, onAction, canManage }: any) {
  const idx = STAGES.findIndex((s: any) => s.id === lead.stage);
  return (
    <Card className="p-3 hover:shadow-md transition-shadow cursor-pointer" >
      <div onClick={() => onOpen(lead.id)}>
        <div className="flex items-start justify-between gap-2">
          <p className="font-medium text-sm text-slate-900 dark:text-white">{lead.name}</p>
          <Badge color={SOURCE_COLORS[lead.source] || "slate"}>{lead.source.replace(/_/g, " ")}</Badge>
        </div>
        <p className="text-xs text-slate-500 mt-1">{lead.phone}</p>
        {lead.requirement && <p className="text-xs text-slate-400 mt-1 line-clamp-2">{lead.requirement}</p>}
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-slate-400">{lead.assignedTo?.name || "Unassigned"}</span>
          {lead.quoteAmount ? <span className="text-xs font-semibold text-emerald-600">₹{lead.quoteAmount.toLocaleString("en-IN")}</span> : null}
        </div>
      </div>
      {/* Quick actions */}
      <div className="flex items-center gap-1 mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
        <a href={`tel:${lead.phone}`} onClick={(e) => e.stopPropagation()} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Call"><Phone size={14} /></a>
        <a href={`https://wa.me/91${lead.phone.replace(/\D/g, "").slice(-10)}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-green-600" title="WhatsApp"><MessageCircle size={14} /></a>
        <button onClick={(e) => { e.stopPropagation(); onAction(lead, "note"); }} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500" title="Log note"><StickyNote size={14} /></button>
        <button onClick={(e) => { e.stopPropagation(); onAction(lead, "fu"); }} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-amber-500" title="Follow-up"><Bell size={14} /></button>
        {canManage && <button onClick={(e) => { e.stopPropagation(); onAction(lead, "reassign"); }} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-500" title="Reassign"><UserPlus size={14} /></button>}
        {lead.stage !== "CONVERTED" && (
          <button onClick={(e) => { e.stopPropagation(); onConvert(lead); }} className="p-1.5 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900/30 text-emerald-600 ml-auto" title="Convert"><UserCheck size={14} /></button>
        )}
      </div>
      {/* Stage move */}
      <div className="flex gap-1 mt-2">
        {idx > 0 && lead.stage !== "CONVERTED" && (
          <button onClick={(e) => { e.stopPropagation(); onMove(lead, STAGES[idx - 1].id); }} className="flex-1 text-[10px] py-1 rounded-md border border-brand-line text-[#3B3530] hover:bg-brand-peach hover:border-brand-orange/40 hover:text-brand-orange transition-colors">← {STAGES[idx - 1].label}</button>
        )}
        {idx < STAGES.length - 1 && lead.stage !== "CONVERTED" && (
          <button onClick={(e) => { e.stopPropagation(); onMove(lead, STAGES[idx + 1].id); }} className="flex-1 text-[10px] py-1 rounded-md border border-brand-line text-[#3B3530] hover:bg-brand-peach hover:border-brand-orange/40 hover:text-brand-orange transition-colors">{STAGES[idx + 1].label} →</button>
        )}
      </div>
    </Card>
  );
}

/* ---------- List view ---------- */
function LeadTable({ leads, onOpen, onConvert, canManage }: any) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
            <tr>
              {["Name", "Contact", "Source", "Stage", "Assigned", "Quote", ""].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {leads.map((l: any) => (
              <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer" onClick={() => onOpen(l.id)}>
                <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{l.name}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{l.phone}<br /><span className="text-xs text-slate-400">{l.email}</span></td>
                <td className="px-4 py-3"><Badge color={SOURCE_COLORS[l.source] || "slate"}>{l.source.replace(/_/g, " ")}</Badge></td>
                <td className="px-4 py-3"><Badge color={STAGES.find((s: any) => s.id === l.stage)?.id === "CONVERTED" ? "green" : "stone"}>{STAGES.find((s: any) => s.id === l.stage)?.label || l.stage}</Badge></td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{l.assignedTo?.name || "—"}</td>
                <td className="px-4 py-3 font-medium">{l.quoteAmount ? `₹${l.quoteAmount.toLocaleString("en-IN")}` : "—"}</td>
                <td className="px-4 py-3">
                  {l.stage !== "CONVERTED" && (
                    <Button variant="secondary" className="!py-1 !px-2 text-xs" onClick={(e) => { e?.stopPropagation(); onConvert(l); }}>Convert</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {leads.length === 0 && <EmptyState message="No leads match the filters" />}
      </div>
    </Card>
  );
}

/* ---------- Follow-ups list ---------- */
function FollowUpList({ followUps, reload }: any) {
  async function done(id: string) {
    await fetch("/api/leads/followups", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: "DONE" }) });
    reload();
  }
  return (
    <Card className="p-5">
      <div className="space-y-3">
        {followUps.map((f: any) => (
          <div key={f.id} className="flex items-center gap-4 rounded-lg border border-slate-200 dark:border-slate-800 p-4">
            <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${new Date(f.dueAt) < new Date() ? "bg-red-500" : "bg-amber-500"}`} />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{f.title}</p>
              <p className="text-xs text-slate-500">{f.lead.name} · {f.lead.phone} · {f.assignee?.name || "Unassigned"}</p>
            </div>
            <span className="text-xs text-slate-500 whitespace-nowrap">Due {new Date(f.dueAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
            <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => done(f.id)}>Done</Button>
          </div>
        ))}
        {followUps.length === 0 && <EmptyState message="No pending follow-ups" />}
      </div>
    </Card>
  );
}

/* ---------- Modals ---------- */
function AddLeadModal({ open, onClose, onSaved }: any) {
  const [form, setForm] = useState({ name: "", phone: "", email: "", source: "MANUAL", requirement: "" });
  const [saving, setSaving] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/leads/manual", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    onSaved(); onClose();
    setForm({ name: "", phone: "", email: "", source: "MANUAL", requirement: "" });
  }
  return (
    <Modal open={open} onClose={onClose} title="Add Lead Manually">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone"><Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
        </div>
        <Field label="Source">
          <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
            {SOURCES.map((s) => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </Select>
        </Field>
        <Field label="Requirement / Notes"><Textarea value={form.requirement} onChange={(e) => setForm({ ...form, requirement: e.target.value })} /></Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Add Lead"}</Button>
        </div>
      </form>
    </Modal>
  );
}

function LeadDetailModal({ lead, open, onClose, onAction, onConvert, canManage, employees, onAssign, reload }: any) {
  const [tab, setTab] = useState<"details" | "notes" | "followups">("details");
  const [notes, setNotes] = useState<any[]>([]);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [assignTo, setAssignTo] = useState("");

  useEffect(() => {
    if (lead) {
      setNotes(lead.notes || []);
      setFollowUps(lead.followUps || []);
    }
  }, [lead]);

  async function logInteraction(type: string) {
    const content = prompt(`Log ${type} interaction - add details:`);
    if (!content) return;
    await fetch(`/api/leads/${lead.id}/notes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content, type }) });
    const r = await fetch(`/api/leads/${lead.id}`);
    const d = await r.json();
    // parent updates via reload callback
    reload?.();
    onClose();
    // reopen handled by parent; simpler: refetch not wired—call onAction path instead
  }

  if (!lead) return null;
  return (
    <Modal open={open} onClose={onClose} title={lead.name} wide>
      <div className="flex flex-wrap gap-1.5 mb-4">
        <Badge color={SOURCE_COLORS[lead.source] || "slate"}>{lead.source.replace(/_/g, " ")}</Badge>
        <Badge color="blue">{STAGES.find((s: any) => s.id === lead.stage)?.label}</Badge>
        {lead.quoteAmount ? <Badge color="green">₹{lead.quoteAmount.toLocaleString("en-IN")}</Badge> : null}
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm mb-4">
        <p><span className="text-slate-500">Phone:</span> <a className="text-brand-orange hover:text-[#EA580C] font-medium" href={`tel:${lead.phone}`}>{lead.phone}</a></p>
        <p><span className="text-slate-500">Email:</span> {lead.email || "—"}</p>
        <p><span className="text-slate-500">Assigned:</span> {lead.assignedTo?.name || "Unassigned"}</p>
        <p><span className="text-slate-500">Created:</span> {new Date(lead.createdAt).toLocaleDateString("en-IN")}</p>
        {lead.requirement && <p className="col-span-2"><span className="text-slate-500">Requirement:</span> {lead.requirement}</p>}
      </div>

      {/* Interaction logging */}
      <div className="flex flex-wrap gap-2 mb-4">
        <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => logInteraction("CALL")}><Phone size={13} /> Call</Button>
        <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => logInteraction("WHATSAPP")}><MessageCircle size={13} /> WhatsApp</Button>
        <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => logInteraction("EMAIL")}><Mail size={13} /> Email</Button>
        <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => onAction("note")}><StickyNote size={13} /> Note</Button>
        <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => onAction("fu")}><Bell size={13} /> Follow-up</Button>
        {canManage && <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => onAction("reassign")}><UserPlus size={13} /> Reassign</Button>}
        {lead.stage !== "CONVERTED" && <Button className="!py-1.5 text-xs" onClick={() => onConvert(lead)}><UserCheck size={13} /> Convert</Button>}
      </div>

      {canManage && employees.length > 0 && (
        <div className="flex gap-2 mb-4">
          <Select value={assignTo} onChange={(e) => setAssignTo(e.target.value)} className="!w-56 !py-1.5 text-xs">
            <option value="">Assign to...</option>
            {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </Select>
          <Button variant="secondary" className="!py-1.5 text-xs" onClick={async () => { if (assignTo) { await onAssign(assignTo); setAssignTo(""); } }}>Assign</Button>
        </div>
      )}

      <div className="flex gap-1 border-b border-slate-200 dark:border-slate-800 mb-4">
        {(["details", "notes", "followups"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === t ? "border-brand-orange text-brand-orange" : "border-transparent text-slate-500 hover:text-brand-espresso"}`}>
            {t === "details" ? "Details" : t === "notes" ? `Notes (${notes.length})` : `Follow-ups (${followUps.length})`}
          </button>
        ))}
      </div>

      {tab === "notes" && (
        <div className="space-y-3 max-h-72 overflow-y-auto">
          {notes.map((n: any) => (
            <div key={n.id} className="rounded-lg bg-slate-50 dark:bg-slate-900/50 p-3 text-sm">
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>{n.type} · {n.author?.name || "System"}</span>
                <span>{new Date(n.createdAt).toLocaleString("en-IN")}</span>
              </div>
              {n.content}
            </div>
          ))}
          {notes.length === 0 && <p className="text-sm text-slate-400">No notes yet</p>}
        </div>
      )}
      {tab === "followups" && (
        <div className="space-y-3 max-h-72 overflow-y-auto">
          {followUps.map((f: any) => (
            <div key={f.id} className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-900/50 p-3 text-sm">
              <div>
                <p className="font-medium">{f.title}</p>
                <p className="text-xs text-slate-400">{new Date(f.dueAt).toLocaleString("en-IN")} · {f.status}</p>
              </div>
            </div>
          ))}
          {followUps.length === 0 && <p className="text-sm text-slate-400">No follow-ups</p>}
        </div>
      )}
      {tab === "details" && (
        <div className="text-sm space-y-2">
          <p className="text-slate-500">Source ref: {lead.sourceRef || "—"}</p>
          {lead.customer && <p className="text-emerald-600 font-medium">Linked customer: {lead.customer.name}</p>}
          <p className="text-xs text-slate-400">Lead ID: {lead.id}</p>
        </div>
      )}
    </Modal>
  );
}

function FollowUpModal({ open, lead, employees, onClose, onSaved }: any) {
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [note, setNote] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/leads/followups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ leadId: lead.id, title, dueAt: new Date(dueAt).toISOString(), note, assigneeId: assigneeId || undefined }) });
    onSaved();
    setTitle(""); setDueAt(""); setNote(""); setAssigneeId("");
  }
  return (
    <Modal open={open} onClose={onClose} title={`Add Follow-up — ${lead?.name || ""}`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Title"><Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Call back about pricing" /></Field>
        <Field label="Due Date & Time"><Input required type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} /></Field>
        <Field label="Note"><Textarea value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        {employees?.length > 0 && (
          <Field label="Assign To"><Select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}><option value="">Lead assignee</option>{employees.map((e: any) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select></Field>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Schedule</Button>
        </div>
      </form>
    </Modal>
  );
}

function NoteModal({ open, lead, onClose, onSaved }: any) {
  const [type, setType] = useState("NOTE");
  const [content, setContent] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch(`/api/leads/${lead.id}/notes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content, type }) });
    onSaved();
    setContent(""); setType("NOTE");
  }
  return (
    <Modal open={open} onClose={onClose} title={`Add Note — ${lead?.name || ""}`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Type">
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="NOTE">Note</option><option value="CALL">Call Log</option><option value="WHATSAPP">WhatsApp</option><option value="EMAIL">Email</option><option value="OTHER">Other</option>
          </Select>
        </Field>
        <Field label="Content"><Textarea required value={content} onChange={(e) => setContent(e.target.value)} /></Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Modal>
  );
}

function ReassignModal({ open, lead, employees, onClose, onSaved }: any) {
  const [userId, setUserId] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch(`/api/leads/${lead.id}/assign`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: userId || null }) });
    onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title={`Reassign — ${lead?.name || ""}`}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Assign To">
          <Select value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="">Unassigned</option>
            {employees.map((e: any) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </Select>
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Reassign</Button>
        </div>
      </form>
    </Modal>
  );
}
