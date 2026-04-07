import { useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { useSocStore } from "../store/useSocStore";
import type { Report } from "../types/soc";

function SeverityBadge({ severity }: { severity: Report["decision"]["severity"] }) {
  const colors = {
    Low: "bg-green-600/20 text-green-400 border-green-500/30",
    Medium: "bg-yellow-600/20 text-yellow-400 border-yellow-500/30",
    High: "bg-orange-600/20 text-orange-400 border-orange-500/30",
    Critical: "bg-red-600/20 text-red-400 border-red-500/30",
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[severity]}`}>
      {severity}
    </span>
  );
}

function ClassificationBadge({ classification }: { classification: Report["decision"]["classification"] }) {
  const colors = {
    benign: "bg-green-600/20 text-green-400 border-green-500/30",
    suspicious: "bg-yellow-600/20 text-yellow-400 border-yellow-500/30",
    malicious: "bg-red-600/20 text-red-400 border-red-500/30",
    unknown: "bg-gray-600/20 text-gray-400 border-gray-500/30",
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[classification]}`}>
      {classification}
    </span>
  );
}

function SkeletonReports() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-10 rounded-2xl bg-slate-900/70" />
      <div className="space-y-4">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="h-60 rounded-2xl bg-slate-900/70" />
        ))}
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const {
    state: { loaded, reports },
  } = useSocStore();
  const [searchTerm, setSearchTerm] = useState("");

  const filteredReports = useMemo(
    () =>
      reports.filter((report) => {
        const query = searchTerm.trim().toLowerCase();
        return (
          !query ||
          report.incidentId.toLowerCase().includes(query) ||
          report.reportId.toLowerCase().includes(query) ||
          report.executiveSummary.toLowerCase().includes(query) ||
          report.technicalSummary.toLowerCase().includes(query)
        );
      }),
    [reports, searchTerm]
  );

  if (!loaded) {
    return <SkeletonReports />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports</h1>
          <p className="text-slate-400 mt-1">Browse analyst-ready incident reports generated from the local SOC data store.</p>
        </div>
        <div className="text-sm text-slate-400">
          {filteredReports.length} of {reports.length} reports
        </div>
      </div>

      <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-4 shadow-lg">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search reports by incident ID, summary, or classification"
            className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-10 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>
      </div>

      {filteredReports.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 p-8 text-center text-slate-400">
          No reports match your search. Try a broader query.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const decision = report.decision ?? {
              severity: "Low" as const,
              confidence: 0,
              classification: "unknown" as const,
              signals: [] as string[],
              alternativesRejected: [] as string[],
              recommendedActions: [] as Array<{ action: string; risk: "low" | "high"; requiresApproval: boolean }> ,
            };
            const mitre = report.mitre ?? [];
            const keyArtifacts = report.keyArtifacts ?? [];
            return (
              <div key={report.reportId} className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg">
                <div className="flex flex-col gap-4 lg:flex-row lg:justify-between lg:items-start">
                  <div>
                    <h3 className="text-lg font-semibold">Report {report.reportId}</h3>
                    <p className="text-slate-400 text-sm">Incident: {report.incidentId}</p>
                    <p className="text-slate-400 text-sm">Created: {new Date(report.createdAt ?? report.generatedAt).toLocaleString()}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <SeverityBadge severity={decision.severity} />
                    <ClassificationBadge classification={decision.classification} />
                  <button
                    type="button"
                    onClick={() => {
                      const json = JSON.stringify(report, null, 2);
                      const blob = new Blob([json], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = `report-${report.reportId}.json`;
                      link.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-2 rounded-2xl border border-blue-500/30 bg-blue-600/20 px-3 py-2 text-sm font-medium text-blue-300 hover:bg-blue-600/30 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    Export JSON
                  </button>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2 mt-6">
                <div className="space-y-3">
                  <div className="text-slate-400 text-sm">Executive Summary</div>
                  <p className="text-slate-100">{report.executiveSummary}</p>
                </div>
                <div className="space-y-3">
                  <div className="text-slate-400 text-sm">Technical Summary</div>
                  <p className="text-slate-100">{report.technicalSummary}</p>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2 mt-6">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="text-slate-400 text-sm mb-3">MITRE Mappings</div>
                  <div className="space-y-2">
                    {mitre.map((mapping, index) => (
                      <div key={index} className="rounded-2xl bg-slate-950/70 p-3">
                        <div className="text-sm font-semibold text-blue-300">{mapping.technique}</div>
                        <div className="text-xs text-slate-500">{mapping.tactic}</div>
                        <p className="mt-2 text-sm text-slate-300">{mapping.justification}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="text-slate-400 text-sm mb-3">Key Artifacts</div>
                  <div className="space-y-2">
                    {keyArtifacts.map((artifact, index) => (
                      <div key={index} className="rounded-2xl bg-slate-950/70 p-3">
                        <div className="text-xs uppercase text-slate-500">{artifact.type}</div>
                        <div className="mt-1 font-mono text-sm text-slate-100">{artifact.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="text-slate-400 text-sm mb-3">Recommended Actions</div>
                <ul className="space-y-2 text-sm text-slate-200">
                  {(decision.recommendedActions ?? []).map((action, index) => (
                    <li key={index} className="flex gap-2">
                      <span className="text-blue-400">•</span>
                      <span>{typeof action === 'string' ? action : action?.action ?? String(action)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
          })}
        </div>
      )}
    </div>
  );
}
