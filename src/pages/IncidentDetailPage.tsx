import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useSocStore } from "../store/useSocStore";
import type { IncidentStatus, FeedbackState } from "../types/soc";
import { CheckCircle, AlertTriangle, ChevronRight, X, Check } from "lucide-react";
import { runResponseAgent } from "../agents/responseAgent";

const tabs = ["Summary", "Timeline", "MITRE", "Decision Trace", "Actions"] as const;

type TabName = (typeof tabs)[number];

function Badge({ children, className }: { children: React.ReactNode; className: string }) {
  return <span className={`px-3 py-1 rounded-full text-sm font-medium border ${className}`}>{children}</span>;
}

function SkeletonDetail() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-3/5 rounded bg-slate-800" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-64 rounded-2xl bg-slate-900/70" />
        <div className="h-64 rounded-2xl bg-slate-900/70" />
      </div>
      <div className="h-80 rounded-2xl bg-slate-900/70" />
    </div>
  );
}

export default function IncidentDetailPage() {
  const { id } = useParams();
  const {
    state: { loaded, reports, playbookRuns },
    getIncidentById,
    updateIncidentStatus,
    submitFeedback,
    updatePlaybookRun,
    addAgentRun,
  } = useSocStore();

  const incident = useMemo(() => (id ? getIncidentById(id) : undefined), [getIncidentById, id]);
  const [activeTab, setActiveTab] = useState<TabName>("Summary");
  const [timelineSearch, setTimelineSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("ALL");
  const [showHighlights, setShowHighlights] = useState(false);
  const [statusChoice, setStatusChoice] = useState<IncidentStatus>(incident?.status ?? "NEW");

  useEffect(() => {
    if (incident) {
      setStatusChoice(incident.status);
    }
  }, [incident]);

  const report = useMemo(
    () => (incident ? reports.find((reportItem) => reportItem.incidentId === incident.incidentId) : undefined),
    [incident, reports]
  );

  const decision = incident?.decision ?? {
    severity: "Low" as const,
    confidence: 0,
    classification: "unknown" as const,
    signals: [] as string[],
    alternativesRejected: [] as string[],
    recommendedActions: [] as Array<{ action: string; risk: "low" | "high"; requiresApproval: boolean }> ,
  };

  const sourceOptions = useMemo(() => {
    if (!incident) return ["ALL"];
    return ["ALL", ...Array.from(new Set(incident.timeline.map((event) => event.source)))];
  }, [incident]);

  const filteredTimeline = useMemo(() => {
    if (!incident) return [];
    return incident.timeline
      .filter((event) => {
        const searchValue = timelineSearch.trim().toLowerCase();
        const matchesSearch =
          !searchValue ||
          event.message.toLowerCase().includes(searchValue) ||
          event.source.toLowerCase().includes(searchValue);
        const matchesSource = sourceFilter === "ALL" || event.source === sourceFilter;
        const matchesHighlight = !showHighlights || event.highlight;
        return matchesSearch && matchesSource && matchesHighlight;
      })
      .sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());
  }, [incident, timelineSearch, sourceFilter, showHighlights]);

  if (!loaded) {
    return <SkeletonDetail />;
  }

  if (!incident) {
    return <div className="rounded-2xl border border-slate-700 bg-slate-950/60 p-8 text-center text-slate-300">Incident not found.</div>;
  }

  const handleStatusUpdate = () => updateIncidentStatus(incident.incidentId, statusChoice);
  const handleFeedback = (feedback: FeedbackState) => submitFeedback(incident.incidentId, feedback);

  const handleApproveAction = (action: string) => {
    if (!incident) return;
    const agentRun = runResponseAgent(incident, action);
    addAgentRun(agentRun.agentRun);
    // Find pending playbook for this action, update to completed
    const pendingPlaybook = playbookRuns.find(p => p.incidentId === incident.incidentId && p.status === "pending_approval" && p.actionsTaken.includes(action));
    if (pendingPlaybook) {
      updatePlaybookRun(pendingPlaybook.runId, { status: "completed" });
    }
  };

  const handleRejectAction = (action: string) => {
    if (!incident) return;
    // Find pending playbook, update to rejected
    const pendingPlaybook = playbookRuns.find(p => p.incidentId === incident.incidentId && p.status === "pending_approval" && p.actionsTaken.includes(action));
    if (pendingPlaybook) {
      updatePlaybookRun(pendingPlaybook.runId, { status: "rejected" });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{incident.title}</h1>
          <p className="text-slate-400 mt-1">{incident.attackType}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge className="bg-orange-600/20 text-orange-300 border-orange-500/30">{incident.severity}</Badge>
          <Badge className="bg-blue-600/20 text-blue-300 border-blue-500/30">{incident.status}</Badge>
          <Badge className="bg-slate-800/50 text-slate-100 border-slate-700">{Math.round(incident.confidence * 100)}% confidence</Badge>
        </div>
      </div>

      <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-1 shadow-lg">
        <div className="flex flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? "bg-blue-600/20 text-blue-300 border border-blue-500/30"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "Summary" && (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg">
              <h2 className="text-lg font-semibold mb-4">Incident Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-slate-400">Incident ID</div>
                  <div className="font-mono">{incident.incidentId}</div>
                </div>
                <div className="space-y-2">
                  <div className="text-slate-400">Created</div>
                  <div>{new Date(incident.createdAt).toLocaleString()}</div>
                </div>
                <div className="space-y-2">
                  <div className="text-slate-400">Last updated</div>
                  <div>{new Date(incident.lastUpdatedAt).toLocaleString()}</div>
                </div>
                <div className="space-y-2">
                  <div className="text-slate-400">Report ID</div>
                  <div className="font-mono">{incident.reportId}</div>
                </div>
              </div>
            </div>

            <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg">
              <h2 className="text-lg font-semibold mb-4">Primary Entities</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1">
                  <div className="text-slate-400">User</div>
                  <div>{incident.primary.user || "N/A"}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-slate-400">Host</div>
                  <div>{incident.primary.host || "N/A"}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-slate-400">Source IP</div>
                  <div>{incident.primary.sourceIp || "N/A"}</div>
                </div>
              </div>
            </div>

            <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg">
              <h2 className="text-lg font-semibold mb-4">Artifacts</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {incident.artifacts.map((artifact, index) => (
                  <div key={index} className="rounded-2xl bg-slate-900/80 p-4">
                    <div className="text-xs uppercase text-slate-500">{artifact.type}</div>
                    <div className="mt-2 font-mono break-all">{artifact.value}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg">
              <h2 className="text-lg font-semibold mb-4">Analyst Actions</h2>
              <div className="space-y-4">
                <label className="block">
                  <span className="text-slate-400 text-sm">Update incident status</span>
                  <select
                    value={statusChoice}
                    onChange={(event) => setStatusChoice(event.target.value as IncidentStatus)}
                    className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100"
                  >
                    <option value="NEW">NEW</option>
                    <option value="INVESTIGATING">INVESTIGATING</option>
                    <option value="DECIDED">DECIDED</option>
                    <option value="CLOSED">CLOSED</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={handleStatusUpdate}
                  className="w-full rounded-2xl bg-blue-600/20 px-4 py-3 text-sm font-semibold text-blue-300 hover:bg-blue-600/30 transition-colors"
                >
                  Save status change
                </button>
              </div>
            </div>

            <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg">
              <h2 className="text-lg font-semibold mb-4">Feedback</h2>
              <p className="text-slate-400 mb-4">
                {incident.feedback ? `Current analyst feedback: ${incident.feedback.replace("_", " ")}` : "No feedback submitted yet."}
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleFeedback("correct")}
                  className="rounded-2xl bg-green-600/20 px-4 py-3 text-sm font-semibold text-green-300 hover:bg-green-600/30 transition-colors"
                >
                  Confirm correct
                </button>
                <button
                  type="button"
                  onClick={() => handleFeedback("false_positive")}
                  className="rounded-2xl bg-red-600/20 px-4 py-3 text-sm font-semibold text-red-300 hover:bg-red-600/30 transition-colors"
                >
                  Mark false positive
                </button>
              </div>
            </div>

            {report && (
              <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg">
                <h2 className="text-lg font-semibold mb-4">Linked Report</h2>
                <div className="space-y-3 text-sm text-slate-200">
                  <div>
                    <div className="text-slate-400">Report ID</div>
                    <div className="font-mono">{report.reportId}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Executive summary</div>
                    <div>{report.executiveSummary}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "Timeline" && (
        <div className="space-y-6">
          <div className="grid gap-3 lg:grid-cols-3">
            <input
              type="search"
              value={timelineSearch}
              onChange={(event) => setTimelineSearch(event.target.value)}
              placeholder="Search timeline events"
              className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            <select
              value={sourceFilter}
              onChange={(event) => setSourceFilter(event.target.value)}
              className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100"
            >
              {sourceOptions.map((source) => (
                <option key={source} value={source}>
                  {source === "ALL" ? "All sources" : source}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100">
              <input
                type="checkbox"
                checked={showHighlights}
                onChange={(event) => setShowHighlights(event.target.checked)}
                className="h-4 w-4 rounded border-slate-600 bg-slate-800 text-blue-500"
              />
              Show highlights only
            </label>
          </div>

          {filteredTimeline.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 p-8 text-center text-slate-400">
              No matching timeline events.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTimeline.map((event, index) => (
                <div
                  key={`${event.ts}-${index}`}
                  className={`rounded-2xl border p-5 ${
                    event.highlight ? "border-yellow-500/30 bg-yellow-900/20" : "border-slate-700 bg-slate-900/80"
                  }`}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-start">
                    <div className="text-sm font-medium text-slate-100">{event.source}</div>
                    <div className="text-sm text-slate-400">{new Date(event.ts).toLocaleString()}</div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-200">{event.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "MITRE" && (
        <div className="grid gap-4 lg:grid-cols-2">
          {incident.mitre.map((mapping, index) => (
            <div key={index} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
              <div className="text-slate-400 text-xs uppercase tracking-wide">{mapping.tactic}</div>
              <div className="mt-2 text-lg font-semibold text-blue-300">{mapping.technique}</div>
              <p className="mt-3 text-sm text-slate-300">{mapping.justification}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === "Decision Trace" && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 text-center shadow-lg">
              <div className="text-sm uppercase tracking-wide text-slate-400">Severity</div>
              <div className="mt-3 text-2xl font-semibold text-orange-300">{decision.severity}</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 text-center shadow-lg">
              <div className="text-sm uppercase tracking-wide text-slate-400">Confidence</div>
              <div className="mt-3 text-2xl font-semibold text-green-300">{Math.round(decision.confidence * 100)}%</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 text-center shadow-lg">
              <div className="text-sm uppercase tracking-wide text-slate-400">Classification</div>
              <div className="mt-3 text-2xl font-semibold text-purple-300 capitalize">{decision.classification}</div>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
              <h3 className="text-lg font-semibold mb-4">Signals</h3>
              <ul className="space-y-3 text-sm text-slate-200">
                {(decision.signals ?? []).map((signal, index) => (
                  <li key={index} className="flex gap-2">
                    <CheckCircle className="mt-1 h-4 w-4 text-green-400" />
                    <span>{signal}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
              <h3 className="text-lg font-semibold mb-4">Alternatives Rejected</h3>
              <ul className="space-y-3 text-sm text-slate-200">
                {(decision.alternativesRejected ?? []).map((item, index) => (
                  <li key={index} className="flex gap-2">
                    <AlertTriangle className="mt-1 h-4 w-4 text-yellow-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
            <h3 className="text-lg font-semibold mb-4">Recommended Actions</h3>
            <ul className="space-y-3 text-sm text-slate-200">
              {(decision.recommendedActions ?? []).map((action, index) => (
                <li key={index} className="flex gap-2">
                  <ChevronRight className="mt-1 h-4 w-4 text-blue-400" />
                  <span>{typeof action === 'string' ? action : action?.action ?? String(action)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {activeTab === "Actions" && (
        <div className="space-y-6">
          {/* Recommended Actions */}
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
            <h3 className="text-lg font-semibold mb-4">Recommended Actions</h3>
            <div className="space-y-3">
              {(decision.recommendedActions ?? []).map((action, index) => {
                const actionText = typeof action === "string" ? action : action?.action ?? String(action);
                const actionRisk = typeof action === "string" ? "low" : action?.risk ?? "low";
                const actionRequiresApproval = typeof action === "string" ? false : action?.requiresApproval ?? false;
                return (
                  <div key={index} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <ChevronRight className="h-4 w-4 text-blue-400" />
                      <span className="text-slate-200">{actionText}</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        actionRisk === "high" ? "bg-red-600/20 text-red-400" : "bg-green-600/20 text-green-400"
                      }`}>
                        {actionRisk}
                      </span>
                    </div>
                    {actionRisk === "high" && actionRequiresApproval && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleApproveAction(actionText)}
                          className="px-3 py-1 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30 transition-colors"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleRejectAction(actionText)}
                          className="px-3 py-1 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pending Playbooks */}
          {playbookRuns.filter(p => p.incidentId === incident.incidentId && p.status === "pending_approval").length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
              <h3 className="text-lg font-semibold mb-4">Pending Approvals</h3>
              <div className="space-y-3">
                {playbookRuns.filter(p => p.incidentId === incident.incidentId && p.status === "pending_approval").map((playbook) => (
                  <div key={playbook.runId} className="flex items-center justify-between p-3 bg-yellow-600/10 border border-yellow-500/30 rounded-lg">
                    <div>
                      <div className="text-slate-200 font-medium">{playbook.playbookName}</div>
                      <div className="text-slate-400 text-sm">{(playbook.actionsTaken ?? []).join(', ')}</div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleApproveAction(playbook.actionsTaken[0])}
                        className="px-3 py-1 bg-green-600/20 text-green-400 rounded-lg hover:bg-green-600/30 transition-colors"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleRejectAction(playbook.actionsTaken[0])}
                        className="px-3 py-1 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
