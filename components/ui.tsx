"use client";

import { ReactNode, useEffect } from "react";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-2xl border border-brand-line shadow-[0_2px_12px_rgba(30,25,22,0.04)] ${className}`}>
      {children}
    </div>
  );
}

export function KpiCard({
  title, value, sub, trend, icon, iconClass = "bg-brand-peach text-brand-orange",
}: {
  title: string; value: ReactNode; sub?: string; trend?: string; icon?: ReactNode; iconClass?: string;
}) {
  return (
    <div className="bg-white border border-brand-line rounded-2xl p-4 shadow-[0_2px_12px_rgba(30,25,22,0.04)] hover:border-brand-orange/40 transition-colors">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-[#6E665F]">{title}</p>
        {icon && <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconClass}`}>{icon}</div>}
      </div>
      <p className="text-2xl font-bold tracking-tight text-brand-espresso tabular-nums mt-2">{value}</p>
      <div className="flex items-center justify-between mt-1.5 gap-2">
        <p className="text-xs text-[#6E665F] truncate">{sub}</p>
        {trend && (
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${
            trend.startsWith("+") || trend === "On track"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : trend === "Needs action"
                ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                : "bg-slate-500/10 text-slate-500 dark:text-slate-400"
          }`}>{trend}</span>
        )}
      </div>
    </div>
  );
}

// @deprecated gradient card kept for backward compat
export function KpiCardGradient({ title, value, sub, icon, gradient }: { title: string; value: ReactNode; sub?: string; icon?: ReactNode; gradient: string }) {
  return (
    <div className={`relative overflow-hidden rounded-xl p-5 text-white ${gradient} shadow-lg`}>
      <div className="absolute -right-4 -top-4 opacity-20">{icon}</div>
      <p className="text-sm font-medium text-white/80">{title}</p>
      <p className="text-3xl font-bold mt-1">{value}</p>
      {sub && <p className="text-xs text-white/70 mt-1">{sub}</p>}
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-brand-line bg-white px-3 py-2 text-sm text-brand-espresso placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-orange/25 focus:border-brand-orange";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#6E665F] mb-1">{label}</label>
      {children}
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className || ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputCls} ${props.className || ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${inputCls} ${props.className || ""}`} />;
}

export function Button({
  children, onClick, variant = "primary", className = "", disabled, type = "button",
}: {
  children: ReactNode; onClick?: (e?: React.MouseEvent) => void; variant?: "primary" | "secondary" | "danger" | "ghost";
  className?: string; disabled?: boolean; type?: "button" | "submit";
}) {
  const styles = {
    primary: "bg-brand-orange hover:bg-[#EA580C] text-white font-semibold rounded-xl shadow-[0_4px_12px_-3px_rgba(242,101,34,0.45)]",
    secondary: "bg-white hover:bg-brand-peach border border-brand-line text-brand-espresso",
    danger: "bg-red-600 hover:bg-red-700 text-white",
    ghost: "hover:bg-brand-peach text-[#6E665F] hover:text-brand-orange",
  }[variant];
  return (
    <button
      type={type} onClick={onClick} disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function Badge({ children, color = "slate" }: { children: ReactNode; color?: string }) {
  const colors: Record<string, string> = {
    slate: "bg-slate-100 text-slate-700",
    stone: "bg-[#F5F2EE] text-[#4A433E]",
    green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
    red: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    amber: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    blue: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
    purple: "bg-[#F5F2EE] text-[#4A433E]",
    pink: "bg-rose-50 text-rose-700",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colors[color] || colors.slate}`}>{children}</span>;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
        >
          <motion.div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className={`relative w-full ${wide ? "max-w-3xl" : "max-w-lg"} max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-brand-line shadow-2xl`}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-brand-line sticky top-0 bg-white z-10">
              <h3 className="font-semibold text-brand-espresso">{title}</h3>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-brand-peach text-slate-500"><X size={18} /></button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function EmptyState({ message = "No records found" }: { message?: string }) {
  return <div className="py-12 text-center text-sm text-slate-400">{message}</div>;
}

export function Spinner({ className = "" }: { className?: string }) {
  return <div className={`animate-spin rounded-full h-6 w-6 border-2 border-brand-orange border-t-transparent ${className}`} />;
}
