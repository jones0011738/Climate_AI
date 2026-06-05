"use client";

import { riskTone } from "@/lib/utils";

export function RiskGauge({ label, score }: { label: string; score: number }) {
  const circumference = 2 * Math.PI * 38;
  const offset = circumference - (score / 100) * circumference;
  return (
    <div className={`rounded-lg border p-4 ${riskTone(score)}`}>
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-300">{label}</span>
        <span className="text-xs uppercase tracking-[0.18em] text-slate-500">risk</span>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <svg className="h-24 w-24" viewBox="0 0 100 100" role="img" aria-label={`${label} score ${score}`}>
          <circle cx="50" cy="50" r="38" stroke="rgba(148,163,184,0.22)" strokeWidth="10" fill="none" />
          <circle
            cx="50"
            cy="50"
            r="38"
            stroke="currentColor"
            strokeWidth="10"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform="rotate(-90 50 50)"
          />
        </svg>
        <div>
          <div className="text-4xl font-semibold text-white">{score}</div>
          <div className="text-xs text-slate-400">0-100 underwriting score</div>
        </div>
      </div>
    </div>
  );
}
