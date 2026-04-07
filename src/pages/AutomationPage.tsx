import { useState } from "react";
import { RotateCcw, CheckCircle, Clock, PlayCircle } from "lucide-react";
import { useSocStore } from "../store/useSocStore";
import { runPipeline } from "../agents/runPipeline";
import { runThreatIntelAgent } from "../agents/threatIntelAgent";
import { runInvestigationAgent } from "../agents/investigationAgent";
import { runReportAgent } from "../agents/reportAgent";
import type { Incident, AgentRun, Report } from "../types/soc";

type PlaybookResult = {
  updatedIncident?: Partial<Incident>;
  agentRun?: AgentRun;
  updatedReport?: Report;
};

const steps = ["Orchestrator", "Investigation", "ThreatIntel", "Decision", "Report"] as const;

export default function AutomationPage() {
  const { state, getIncidentById, updateIncident, addAgentRun, upsertReport, addPlaybookRun } = useSocStore();
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>("");
  const [isReplaying, setIsReplaying] = useState(false);
  const [stepStatuses, setStepStatuses] = useState<Record<string, { status: "pending" | "running" | "completed"; summary: string }>>({});

  type Playbook = {
    name: string;
    description: string;
    risk: "low" | "high";
    runner: (incident: Incident) => Promise<PlaybookResult>;
  };

  const playbooks: Playbook[] = [
    {
      name: "Enrich IOCs",
      description: "Check artifacts against threat intelligence feeds",
      risk: "low",
      runner: async (incident: Incident): Promise<PlaybookResult> => {
        const result = runThreatIntelAgent(incident);
        return { updatedIncident: result.updatedIncident, agentRun: result.agentRun };
      },
    },
    {
      name: "Expand timeline window",
      description: "Gather additional timeline events from logs",
      risk: "low",
      runner: async (incident: Incident): Promise<PlaybookResult> => {
        const result = runInvestigationAgent(incident);
        return { updatedIncident: result.updatedIncident, agentRun: result.agentRun };
      },
    },
    {
      name: "Generate executive summary",
      description: "Create report with executive and technical summaries",
      risk: "low",
      runner: async (incident: Incident): Promise<PlaybookResult> => {
        const result = runReportAgent(incident);
        return { updatedReport: result.updatedReport, agentRun: result.agentRun };
      },
    },
    {
      name: "Simulate disable user",
      description: "Disable user account and revoke access",
      risk: "high",
      runner: async (): Promise<PlaybookResult> => {
        return {};
      },
    },
    {
      name: "Simulate isolate host",
      description: "Isolate host from network",
      risk: "high",
      runner: async (): Promise<PlaybookResult> => {
        return {};
      },
    },
  ];

  const handleReplay = async () => {
    if (!selectedIncidentId) return;
    const incident = getIncidentById(selectedIncidentId);
    if (!incident) return;

    setIsReplaying(true);
    setStepStatuses(steps.reduce((acc, step) => ({ ...acc, [step]: { status: "pending", summary: "" } }), {}));

    try {
      const result = await runPipeline(incident, (step, status, summary) => {
        setStepStatuses(prev => ({ ...prev, [step]: { status, summary } }));
      });

      // Apply updates
      if (result.updatedIncident) {
        updateIncident(selectedIncidentId, result.updatedIncident);
      }
      result.agentRuns.forEach(addAgentRun);
      if (result.updatedReport) {
        upsertReport(result.updatedReport);
      }
    } catch (error) {
      console.error("Replay failed:", error);
    } finally {
      setIsReplaying(false);
    }
  };

  const handleRunPlaybook = async (playbook: Playbook) => {
    if (!selectedIncidentId) return;
    const incident = getIncidentById(selectedIncidentId);
    if (!incident) return;

    const runId = `play-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const startedAt = new Date().toISOString();

    const result = await playbook.runner(incident);

    if (result.agentRun) {
      addAgentRun(result.agentRun);
    }
    if (result.updatedIncident) {
      updateIncident(selectedIncidentId, result.updatedIncident);
    }
    if (result.updatedReport) {
      upsertReport(result.updatedReport);
    }

    const status = playbook.risk === "high" ? "pending_approval" : "completed";
    const endedAt = new Date().toISOString();
    addPlaybookRun({
      runId,
      incidentId: selectedIncidentId,
      playbookName: playbook.name,
      startedAt,
      endedAt,
      status,
      steps: [playbook.description],
      summary: `${playbook.name} ${status === "pending_approval" ? "awaiting approval" : "completed"}`,
      actionsTaken: [playbook.description],
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-3">
        <PlayCircle className="h-8 w-8 text-blue-400" />
        <h1 className="text-3xl font-bold text-white">Automation</h1>
      </div>

      {/* Replay Incident */}
      <div className="rounded-2xl bg-slate-900/70 p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Replay Incident</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Select Incident</label>
            <select
              value={selectedIncidentId}
              onChange={(e) => setSelectedIncidentId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-lg text-white"
            >
              <option value="">Choose an incident...</option>
              {state.incidents.map((incident) => (
                <option key={incident.incidentId} value={incident.incidentId}>
                  {incident.incidentId}: {incident.title}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleReplay}
            disabled={!selectedIncidentId || isReplaying}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 text-white rounded-lg transition-colors"
          >
            <RotateCcw className="h-4 w-4" />
            {isReplaying ? "Replaying..." : "Start Replay"}
          </button>

          {/* Stepper */}
          <div className="space-y-2">
            {steps.map((step) => {
              const status = stepStatuses[step]?.status || "pending";
              const summary = stepStatuses[step]?.summary || "";
              return (
                <div key={step} className="flex items-center gap-3 p-3 bg-slate-800/50 rounded-lg">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                    status === "completed" ? "bg-green-600" :
                    status === "running" ? "bg-blue-600 animate-pulse" :
                    "bg-slate-600"
                  }`}>
                    {status === "completed" ? <CheckCircle className="h-4 w-4 text-white" /> :
                     status === "running" ? <Clock className="h-4 w-4 text-white" /> :
                     <div className="w-2 h-2 bg-slate-400 rounded-full" />}
                  </div>
                  <div className="flex-1">
                    <div className="text-white font-medium">{step}</div>
                    {summary && <div className="text-slate-400 text-sm">{summary}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Playbooks */}
      <div className="rounded-2xl bg-slate-900/70 p-6">
        <h2 className="text-xl font-semibold text-white mb-4">Playbooks</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {playbooks.map((playbook) => (
            <div key={playbook.name} className="p-4 bg-slate-800/50 rounded-lg">
              <div className="flex items-start justify-between mb-2">
                <h3 className="text-white font-medium">{playbook.name}</h3>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  playbook.risk === "high" ? "bg-red-600/20 text-red-400" : "bg-green-600/20 text-green-400"
                }`}>
                  {playbook.risk}
                </span>
              </div>
              <p className="text-slate-400 text-sm mb-3">{playbook.description}</p>
              <button
                onClick={() => handleRunPlaybook(playbook)}
                disabled={!selectedIncidentId}
                className="w-full px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                Run Playbook
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}