"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Analysis } from "@/lib/api";

export async function downloadAnalysisPdf(analysis: Analysis | null) {
  if (!analysis) return;
  const jsPdf = (await import("jspdf")).default;
  const doc = new jsPdf({ unit: "pt", format: "a4" });
  const reportText = `ClimateRisk AI\n${analysis.location}\n\n${analysis.report}`;
  const lines = doc.splitTextToSize(reportText, 510);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("ClimateRisk AI Investment Report", 40, 45);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(lines.slice(2), 40, 80);
  doc.save(`climaterisk-${analysis.property_id}.pdf`);
}

export function ReportPanel({ analysis }: { analysis: Analysis | null }) {
  async function downloadPdf() {
    await downloadAnalysisPdf(analysis);
  }

  return (
    <div className="glass rounded-lg p-5" id="report-panel">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-sm uppercase tracking-[0.2em] text-slate-500">NVIDIA LLM Report</div>
          <h2 className="mt-1 text-xl font-semibold text-white">Investment Committee Brief</h2>
        </div>
        <Button onClick={downloadPdf} disabled={!analysis} title="Download PDF">
          <Download className="h-4 w-4" />
          PDF
        </Button>
      </div>
      <pre className="max-h-[520px] whitespace-pre-wrap rounded-md border border-border bg-black/25 p-4 text-sm leading-6 text-slate-200">
        {analysis?.report ?? "Run an analysis to generate an investment-grade climate report."}
      </pre>
    </div>
  );
}
