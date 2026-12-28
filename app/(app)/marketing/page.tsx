"use client";

import { useEffect, useState } from "react";
import { Plus, Sparkles, Trash2, ExternalLink, CheckSquare, Square } from "lucide-react";
import { Card, Button, Modal, Field, Input, Select, Textarea, Badge, EmptyState, Spinner } from "@/components/ui";

const SEO_CHECKLIST = [
  "Meta titles & descriptions optimized for target keywords",
  "Heading structure (H1/H2/H3) correct on all pages",
  "Image alt tags added for all product images",
  "Page load speed under 3 seconds (mobile)",
  "Mobile-responsive layout verified",
  "SSL certificate active (HTTPS)",
  "XML sitemap submitted to Google Search Console",
  "Local SEO: Google Business Profile updated",
  "Schema markup for local business added",
  "Internal linking between product pages",
];
const OFFPAGE = [
  "Google Business Profile posts weekly",
  "Quora answers on medicine-related questions",
  "Reddit (r/IndianFitness, health subs) helpful posts",
  "JustDial / Sulekha / Practo listings claimed",
  "Local pharmacy directories updated",
  "Customer reviews encouraged after each sale",
];

export default function MarketingPage() {
  const [tab, setTab] = useState<"campaigns" | "seo" | "content">("campaigns");
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [campOpen, setCampOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [checkedOn, setCheckedOn] = useState<Record<string, boolean>>({});
  const [checkedOff, setCheckedOff] = useState<Record<string, boolean>>({});

  async function load() {
    setLoading(true);
    const [c, p] = await Promise.all([fetch("/api/campaigns"), fetch("/api/content")]);
    setCampaigns((await c.json()).campaigns || []);
    setPosts((await p.json()).posts || []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["campaigns", "seo", "content"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${tab === t ? "bg-brand-espresso text-white" : "bg-white border border-brand-line text-[#57504B] hover:bg-brand-peach hover:text-brand-orange"}`}>
            {t === "campaigns" ? "Campaigns" : t === "seo" ? "SEO Checklist" : "Content Studio"}
          </button>
        ))}
        <div className="flex-1" />
        {tab === "campaigns" && <Button onClick={() => setCampOpen(true)}><Plus size={16} /> New Campaign</Button>}
        {tab === "content" && <Button onClick={() => setAiOpen(true)}><Sparkles size={16} /> AI Generate</Button>}
      </div>

      {loading ? <div className="flex justify-center py-20"><Spinner /></div> : tab === "campaigns" ? (
        <CampaignTable campaigns={campaigns} reload={load} />
      ) : tab === "seo" ? (
        <SEOChecklist checkedOn={checkedOn} setCheckedOn={setCheckedOn} checkedOff={checkedOff} setCheckedOff={setCheckedOff} />
      ) : (
        <ContentStudio posts={posts} reload={load} />
      )}

      <CampaignModal open={campOpen} onClose={() => setCampOpen(false)} onSaved={() => { setCampOpen(false); load(); }} />
      <AIModal open={aiOpen} onClose={() => setAiOpen(false)} onSaved={load} />
    </div>
  );
}

function CampaignTable({ campaigns, reload }: any) {
  const totalSpend = campaigns.reduce((s: number, c: any) => s + c.spend, 0);
  const totalLeads = campaigns.reduce((s: number, c: any) => s + c.leads, 0);
  const totalConv = campaigns.reduce((s: number, c: any) => s + c.conversions, 0);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        {[["Total Spend", `₹${totalSpend.toLocaleString("en-IN")}`], ["Leads", totalLeads], ["Conversions", totalConv]].map(([t, v]) => (
          <Card key={t as string} className="p-4 text-center"><p className="text-2xl font-bold text-brand-espresso tabular-nums">{v}</p><p className="text-xs text-[#6E665F] mt-1">{t}</p></Card>
        ))}
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-800">
              <tr>{["Campaign", "Platform", "Budget", "Spend", "Leads", "Conv.", "Rate", "Status"].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {campaigns.map((c: any) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3"><Badge color="stone">{c.platform.replace(/_/g, " ")}</Badge></td>
                  <td className="px-4 py-3">₹{c.budget.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3">₹{c.spend.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 font-semibold">{c.leads}</td>
                  <td className="px-4 py-3">{c.conversions}</td>
                  <td className="px-4 py-3">{c.leads ? ((c.conversions / c.leads) * 100).toFixed(1) : 0}%</td>
                  <td className="px-4 py-3">
                    <button onClick={async () => { await fetch("/api/campaigns", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id, status: c.status === "ACTIVE" ? "PAUSED" : "ACTIVE" }) }); reload(); }}>
                      <Badge color={c.status === "ACTIVE" ? "green" : "slate"}>{c.status}</Badge>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {campaigns.length === 0 && <EmptyState />}
        </div>
      </Card>
    </div>
  );
}

function SEOChecklist({ checkedOn, setCheckedOn, checkedOff, setCheckedOff }: any) {
  const done = Object.values(checkedOn).filter(Boolean).length;
  const doneOff = Object.values(checkedOff).filter(Boolean).length;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5">
        <h3 className="font-semibold mb-1">On-Page SEO</h3>
        <p className="text-xs text-slate-400 mb-4">{done}/{SEO_CHECKLIST.length} completed</p>
        <div className="space-y-2">
          {SEO_CHECKLIST.map((item) => (
            <button key={item} onClick={() => setCheckedOn({ ...checkedOn, [item]: !checkedOn[item] })} className="w-full flex items-center gap-3 text-left text-sm p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
              {checkedOn[item] ? <CheckSquare size={18} className="text-emerald-500" /> : <Square size={18} className="text-slate-300" />}
              <span className={checkedOn[item] ? "line-through text-slate-400" : ""}>{item}</span>
            </button>
          ))}
        </div>
      </Card>
      <div className="space-y-4">
        <Card className="p-5">
          <h3 className="font-semibold mb-1">Off-Page & Community</h3>
          <p className="text-xs text-slate-400 mb-4">{doneOff}/{OFFPAGE.length} completed</p>
          <div className="space-y-2">
            {OFFPAGE.map((item) => (
              <button key={item} onClick={() => setCheckedOff({ ...checkedOff, [item]: !checkedOff[item] })} className="w-full flex items-center gap-3 text-left text-sm p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50">
                {checkedOff[item] ? <CheckSquare size={18} className="text-emerald-500" /> : <Square size={18} className="text-slate-300" />}
                <span className={checkedOff[item] ? "line-through text-slate-400" : ""}>{item}</span>
              </button>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-3">Community Post Planner</h3>
          <div className="space-y-2 text-sm">
            {[
              ["Quora", "Answer questions on 'best medicines for cold/fever', 'generic vs branded'"],
              ["Reddit", "Share monsoon health tips in r/IndianFitness & health subs"],
              ["Quora", "Explain prescription rules & why some medicines need Rx"],
              ["Local Groups", "Weekly health awareness posts in colony WhatsApp/Facebook groups"],
            ].map(([p, t], i) => (
              <div key={i} className="flex items-start gap-2 rounded-lg bg-slate-50 dark:bg-slate-900/50 p-3">
                <Badge color="pink">{p}</Badge>
                <p className="text-xs text-slate-600 dark:text-slate-300">{t}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ContentStudio({ posts, reload }: any) {
  const [filter, setFilter] = useState("");
  const filtered = posts.filter((p: any) => !filter || p.type === filter || p.platform === filter);
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {["", "BLOG", "CAPTION", "AD_COPY", "COMMUNITY"].map((t) => (
          <button key={t} onClick={() => setFilter(t)} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === t ? "bg-brand-espresso text-white" : "bg-white border border-brand-line text-[#57504B] hover:bg-brand-peach hover:text-brand-orange"}`}>{t || "All"}</button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((p: any) => (
          <Card key={p.id} className="p-5">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="font-semibold text-sm">{p.title}</h3>
                <div className="flex gap-1.5 mt-1">
                  <Badge color="stone">{p.type}</Badge>
                  {p.platform && <Badge color="stone">{p.platform}</Badge>}
                  <Badge color={p.status === "PUBLISHED" ? "green" : p.status === "SCHEDULED" ? "amber" : "slate"}>{p.status}</Badge>
                </div>
              </div>
              <button onClick={async () => { await fetch("/api/content", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id }) }).catch(() => {}); reload(); }} className="p-1.5 text-slate-400 hover:text-red-500"><Trash2 size={15} /></button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-4 whitespace-pre-wrap">{p.body}</p>
            {p.scheduledAt && <p className="text-xs text-slate-400 mt-2">Scheduled: {new Date(p.scheduledAt).toLocaleString("en-IN")}</p>}
          </Card>
        ))}
        {filtered.length === 0 && <div className="col-span-full"><EmptyState message="No content yet — use AI Generate" /></div>}
      </div>
    </div>
  );
}

function CampaignModal({ open, onClose, onSaved }: any) {
  const [form, setForm] = useState({ name: "", platform: "FACEBOOK", budget: 0, spend: 0, leads: 0, conversions: 0 });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/campaigns", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    onSaved();
  }
  return (
    <Modal open={open} onClose={onClose} title="New Campaign">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Platform">
          <Select value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })}>
            <option value="FACEBOOK">Facebook</option><option value="INSTAGRAM">Instagram</option><option value="GOOGLE_ADS">Google Ads</option><option value="WEBSITE">Website</option><option value="OTHER">Other</option>
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Budget (₹)"><Input type="number" value={form.budget} onChange={(e) => setForm({ ...form, budget: +e.target.value })} /></Field>
          <Field label="Spend (₹)"><Input type="number" value={form.spend} onChange={(e) => setForm({ ...form, spend: +e.target.value })} /></Field>
          <Field label="Leads"><Input type="number" value={form.leads} onChange={(e) => setForm({ ...form, leads: +e.target.value })} /></Field>
          <Field label="Conversions"><Input type="number" value={form.conversions} onChange={(e) => setForm({ ...form, conversions: +e.target.value })} /></Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit">Create</Button>
        </div>
      </form>
    </Modal>
  );
}

function AIModal({ open, onClose, onSaved }: any) {
  const [type, setType] = useState("CAPTION");
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("Instagram");
  const [result, setResult] = useState<{ content: string; ai: boolean } | null>(null);
  const [generating, setGenerating] = useState(false);
  const [title, setTitle] = useState("");

  async function generate(save = false) {
    setGenerating(true);
    const r = await fetch("/api/content", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, topic, platform, save, title: title || topic }) });
    const d = await r.json();
    setResult({ content: d.content, ai: d.ai });
    setGenerating(false);
    if (save) onSaved();
  }

  return (
    <Modal open={open} onClose={onClose} title="AI Content Generator" wide>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-4">
          <Field label="Content Type">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="CAPTION">Social Media Caption</option>
              <option value="BLOG">Blog Post</option>
              <option value="AD_COPY">Ad Copy</option>
              <option value="COMMUNITY">Community Post (Quora/Reddit)</option>
            </Select>
          </Field>
          <Field label="Topic / Product"><Input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Vitamin D3 supplements" /></Field>
          <Field label="Platform"><Input value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="Instagram / Facebook / Google" /></Field>
          <Field label="Title (when saving)"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Defaults to topic" /></Field>
          <div className="flex gap-2">
            <Button onClick={() => generate(false)} disabled={generating || topic.length < 3}>
              {generating ? "Generating..." : "Generate"} <Sparkles size={14} />
            </Button>
            <Button variant="secondary" onClick={() => generate(true)} disabled={generating || topic.length < 3}>Generate & Save</Button>
          </div>
          {result && <p className="text-xs text-slate-400">{result.ai ? "Generated by OpenAI" : "Generated from template (set OPENAI_API_KEY for AI)"}</p>}
        </div>
        <div>
          <Field label="Output">
            <Textarea value={result?.content || ""} readOnly className="min-h-[280px] font-mono text-xs" placeholder="Generated content will appear here..." />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
