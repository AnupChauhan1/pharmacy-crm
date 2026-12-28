"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Cross, Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setLoading(false);
    if (res.ok) {
      router.push("/dashboard");
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Login failed");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-cream p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-orange text-white mb-4 shadow-lg shadow-orange-200">
            <Cross size={26} strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold text-brand-espresso">PharmaCRM</h1>
          <p className="text-sm text-slate-500 mt-1">Business Management System</p>
        </div>
        <form onSubmit={submit} className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(30,25,22,0.06)] p-8 space-y-4 border border-brand-line">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-brand-line bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange"
              placeholder="you@pharmacy.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-brand-line bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-orange/40 focus:border-brand-orange"
              placeholder="••••••••"
            />
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-brand-orange hover:bg-[#EA580C] disabled:opacity-60 text-white font-semibold py-2.5 text-sm transition-colors shadow-[0_4px_14px_-3px_rgba(242,101,34,0.5)]"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            Sign In
          </button>
          <div className="pt-2 border-t border-brand-line">
            <p className="text-xs text-slate-400 text-center">Demo accounts: owner@pharmacy.com / Owner@123 · manager@pharmacy.com / Manager@123 · employee@pharmacy.com / Employee@123</p>
          </div>
        </form>
      </div>
    </div>
  );
}
