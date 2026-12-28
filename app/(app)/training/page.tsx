"use client";

import { useEffect, useState } from "react";
import { PlayCircle, CheckCircle2, Clock, HelpCircle, FileText, Award } from "lucide-react";
import { Card, Button, Modal, Badge, Spinner } from "@/components/ui";

function ProgressBar({ pct }: { pct: number }) {
  return (
    <div className="w-full h-2 rounded-full bg-brand-line overflow-hidden">
      <div className="h-full bg-brand-orange rounded-full transition-all" style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function TrainingPage() {
  const [data, setData] = useState<any>(null);
  const [quizModule, setQuizModule] = useState<any>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [quizResult, setQuizResult] = useState<{ score: number; total: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [myId, setMyId] = useState("");
  const [role, setRole] = useState("");

  async function load() {
    const r = await fetch("/api/training");
    const d = await r.json();
    setData(d);
    setMyId(d.myId);
  }
  useEffect(() => {
    load();
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setRole(d.user?.role || ""));
  }, []);

  if (!data) return <div className="flex justify-center py-20"><Spinner /></div>;
  const modules = data.modules || [];
  const myCompleted = modules.filter((m: any) => m.records?.[0]?.status === "COMPLETED").length;
  const myPct = modules.length ? Math.round((myCompleted / modules.length) * 100) : 0;

  async function markStatus(moduleId: string, status: string, score?: number) {
    await fetch("/api/training/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ moduleId, status, score }) });
    load();
  }

  async function submitQuiz() {
    setSubmitting(true);
    const r = await fetch("/api/training/quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ moduleId: quizModule.id, answers }) });
    const d = await r.json();
    setQuizResult({ score: d.score, total: d.total });
    setSubmitting(false);
    load();
  }

  return (
    <div className="space-y-6">
      {/* My progress */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">My Training Progress</h3>
          <span className="text-sm font-bold text-brand-espresso tabular-nums">{myCompleted}/{modules.length} · {myPct}%</span>
        </div>
        <ProgressBar pct={myPct} />
      </Card>

      {/* Team progress for managers+ */}
      {role !== "EMPLOYEE" && data.teamProgress?.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold mb-4">Team Progress</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {data.teamProgress.map((t: any) => (
              <div key={t.userId}>
                <div className="flex justify-between text-sm mb-1"><span className="font-medium">{t.name}</span><span className="text-slate-500">{t.pct}%</span></div>
                <ProgressBar pct={t.pct} />
                <p className="text-xs text-slate-400 mt-1">{t.completed}/{t.total} modules</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Modules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {modules.map((m: any) => {
          const rec = m.records?.[0];
          const status = rec?.status || "NOT_STARTED";
          const quiz = m.quiz as any;
          return (
            <Card key={m.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <h3 className="font-semibold">{m.title}</h3>
                  <p className="text-sm text-slate-500 mt-1">{m.description}</p>
                </div>
                <Badge color={status === "COMPLETED" ? "green" : status === "IN_PROGRESS" ? "amber" : "slate"}>
                  {status.replace(/_/g, " ")}
                </Badge>
              </div>
              {rec?.score != null && (
                <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1"><Award size={13} /> Quiz score: {rec.score}%</p>
              )}
              <div className="flex flex-wrap gap-2 mt-4">
                {m.videoUrl && (
                  <a href={m.videoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-orange hover:text-[#EA580C]">
                    <PlayCircle size={15} /> Watch video
                  </a>
                )}
                {status === "NOT_STARTED" && <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => markStatus(m.id, "IN_PROGRESS")}><Clock size={13} /> Start</Button>}
                {status === "IN_PROGRESS" && (
                  <>
                    <Button variant="secondary" className="!py-1.5 text-xs" onClick={() => { setQuizModule(m); setAnswers([]); setQuizResult(null); }}><HelpCircle size={13} /> Take Quiz</Button>
                    <Button variant="ghost" className="!py-1.5 text-xs" onClick={() => markStatus(m.id, "COMPLETED")}>Mark Done</Button>
                  </>
                )}
                {status === "COMPLETED" && <span className="text-xs text-emerald-600 flex items-center gap-1"><CheckCircle2 size={14} /> Completed{rec?.completedAt ? ` · ${new Date(rec.completedAt).toLocaleDateString("en-IN")}` : ""}</span>}
              </div>
              {m.docs?.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {m.docs.map((d: any) => (
                    <a key={d.id} href={d.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs text-brand-orange hover:text-[#EA580C]">
                      <FileText size={12} /> {d.title}{d.product ? ` (${d.product.name})` : ""}
                    </a>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Quiz modal */}
      <Modal open={!!quizModule} onClose={() => setQuizModule(null)} title={`Quiz: ${quizModule?.title || ""}`} wide>
        {quizResult ? (
          <div className="text-center py-6">
            <Award size={48} className="mx-auto text-amber-500 mb-3" />
            <p className="text-3xl font-bold">{quizResult.score}/{quizResult.total}</p>
            <p className="text-sm text-slate-500 mt-1">{quizResult.score === quizResult.total ? "Perfect score!" : quizResult.score >= quizResult.total / 2 ? "Good job!" : "Keep studying and try again."}</p>
            <Button className="mt-4" onClick={() => { setQuizModule(null); setQuizResult(null); }}>Close</Button>
          </div>
        ) : quizModule?.quiz?.questions ? (
          <div className="space-y-5">
            {(quizModule.quiz.questions as any[]).map((q: any, qi: number) => (
              <div key={qi}>
                <p className="font-medium text-sm mb-2">{qi + 1}. {q.q}</p>
                <div className="space-y-1.5">
                  {q.options.map((opt: string, oi: number) => (
                    <button key={oi} onClick={() => { const a = [...answers]; a[qi] = oi; setAnswers(a); }}
                      className={`w-full text-left text-sm px-3 py-2 rounded-lg border transition-colors ${answers[qi] === oi ? "border-brand-orange bg-brand-peach text-brand-espresso" : "border-brand-line text-slate-700 hover:bg-brand-peach/50"}`}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <Button onClick={submitQuiz} disabled={submitting || answers.length < quizModule.quiz.questions.length}>
              {submitting ? "Submitting..." : "Submit Quiz"}
            </Button>
          </div>
        ) : <p className="text-sm text-slate-400">No quiz available for this module.</p>}
      </Modal>
    </div>
  );
}
