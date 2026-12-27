"use client";

import { ReactNode, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, Variants } from "framer-motion";

export const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } },
};

export function Stagger({ children, className = "" }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={staggerParent}
      initial={reduce ? false : "hidden"}
      animate="show"
    >
      {children}
    </motion.div>
  );
}

export function FadeUp({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      variants={fadeUp}
      transition={{ delay }}
      initial={reduce ? false : "hidden"}
      animate="show"
    >
      {children}
    </motion.div>
  );
}

// Animated counter: counts from 0 to `value` over `duration` ms (ease-out).
export function AnimatedNumber({
  value, duration = 1000, decimals = 0, prefix = "", suffix = "", className = "",
}: {
  value: number; duration?: number; decimals?: number; prefix?: string; suffix?: string; className?: string;
}) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);
  const raf = useRef<number>(0);

  useEffect(() => {
    if (reduce) { setDisplay(value); return; }
    const start = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      setDisplay(from + (value - from) * eased);
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration, reduce]);

  const formatted = display.toLocaleString("en-IN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return <span className={`tabular-nums ${className}`}>{prefix}{formatted}{suffix}</span>;
}

// KPI stat card with hover lift + glow, used on dashboard.
export function MotionStatCard({
  title, value, sub, trend, icon, iconClass, format, suffix,
}: {
  title: string;
  value: number;
  sub?: string;
  trend?: string;
  icon?: ReactNode;
  iconClass?: string;
  format?: (n: number) => ReactNode;
  suffix?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      variants={fadeUp}
      whileHover={reduce ? undefined : { y: -3 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 shadow-sm hover:border-slate-300 dark:hover:border-indigo-500/40 dark:hover:shadow-[0_0_24px_rgba(99,102,241,0.12)] transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
        {icon && (
          <motion.div
            whileHover={reduce ? undefined : { scale: 1.08 }}
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconClass}`}
          >
            {icon}
          </motion.div>
        )}
      </div>
      <p className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums mt-2">
        {format ? format(value) : <AnimatedNumber value={value} suffix={suffix} />}
      </p>
      <div className="flex items-center justify-between mt-1.5 gap-2">
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{sub}</p>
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
    </motion.div>
  );
}
