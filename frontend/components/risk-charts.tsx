"use client";

import type React from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RiskTrendPoint } from "@/lib/api";

export function RiskCharts({ trend }: { trend: RiskTrendPoint[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <ChartShell title="Temperature Trend">
        <AreaChart data={trend}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.12)" />
          <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip contentStyle={{ background: "#0b1117", border: "1px solid #334155" }} />
          <Area type="monotone" dataKey="temperature" stroke="#14b8a6" fill="#14b8a633" />
        </AreaChart>
      </ChartShell>
      <ChartShell title="Rainfall">
        <BarChart data={trend}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.12)" />
          <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <Tooltip contentStyle={{ background: "#0b1117", border: "1px solid #334155" }} />
          <Bar dataKey="rainfall" fill="#f59e0b" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ChartShell>
      <ChartShell title="Risk Evolution">
        <AreaChart data={trend}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.12)" />
          <XAxis dataKey="day" tick={{ fill: "#94a3b8", fontSize: 11 }} />
          <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} domain={[0, 100]} />
          <Tooltip contentStyle={{ background: "#0b1117", border: "1px solid #334155" }} />
          <Area type="monotone" dataKey="investment_risk" stroke="#ef4444" fill="#ef444433" />
        </AreaChart>
      </ChartShell>
    </div>
  );
}

function ChartShell({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <div className="glass rounded-lg p-4">
      <div className="mb-3 text-sm font-medium text-slate-200">{title}</div>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
