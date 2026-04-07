import { useMemo, useState } from "react";
import { useSocStore } from "../store/useSocStore";
import type { AgentRun } from "../types/soc";
import { Users, CheckCircle, XCircle } from "lucide-react";

function StatusBadge({ status }: { status: AgentRun["status"] }) {
  const colors = {
    success: "bg-green-600/20 text-green-400 border-green-500/30",
    failed: "bg-red-600/20 text-red-400 border-red-500/30",
    completed: "bg-blue-600/20 text-blue-400 border-blue-500/30",
  } as const;
  const Icon = status === "success" ? CheckCircle : status === "failed" ? XCircle : CheckCircle;
  return (
    <span className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${colors[status]}`}>
      <Icon className="w-3 h-3" />
      {status}
    </span>
  );
}

function AgentBadge({ agent }: { agent: AgentRun["agent"] }) {
  const colors = {
    Orchestrator: "bg-blue-600/20 text-blue-400 border-blue-500/30",
    OrchestratorAgent: "bg-blue-600/20 text-blue-400 border-blue-500/30",
    InvestigationAgent: "bg-purple-600/20 text-purple-400 border-purple-500/30",
    ThreatIntelAgent: "bg-green-600/20 text-green-400 border-green-500/30",
    DecisionAgent: "bg-orange-600/20 text-orange-400 border-orange-500/30",
    ResponseAgent: "bg-red-600/20 text-red-400 border-red-500/30",
    ReportAgent: "bg-indigo-600/20 text-indigo-400 border-indigo-500/30",
  } as const;
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[agent]}`}>
      {agent}
    </span>
  );
}

function SkeletonAgents() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-10 rounded-2xl bg-slate-900/70" />
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-44 rounded-2xl bg-slate-900/70" />
        ))}
      </div>
    </div>
  );
}

export default function AgentsPage() {
  const {
    state: { agentRuns, incidents, loaded },
  } = useSocStore();
  const [agentFilter, setAgentFilter] = useState("ALL");
  const [incidentFilter, setIncidentFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  const agentOptions = useMemo(
    () => ["ALL", ...Array.from(new Set(agentRuns.map((run) => run.agent)))],
    [agentRuns]
  );

  const incidentOptions = useMemo(
    () => ["ALL", ...Array.from(new Set(incidents.map((incident) => incident.incidentId)))],
    [incidents]
  );

  const filteredRuns = useMemo(
    () =>
      agentRuns
        .filter((run) => {
          const query = searchTerm.trim().toLowerCase();
          const matchesSearch =
            !query ||
            run.runId.toLowerCase().includes(query) ||
            run.incidentId.toLowerCase().includes(query) ||
            run.inputSummary.toLowerCase().includes(query) ||
            run.outputSummary.toLowerCase().includes(query);
          const matchesAgent = agentFilter === "ALL" || run.agent === agentFilter;
          const matchesIncident = incidentFilter === "ALL" || run.incidentId === incidentFilter;
          return matchesSearch && matchesAgent && matchesIncident;
        })
        .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()),
    [agentRuns, searchTerm, agentFilter, incidentFilter]
  );

  const incidentTitleById = useMemo(
    () => new Map(incidents.map((incident) => [incident.incidentId, incident.title])),
    [incidents]
  );

  if (!loaded) {
    return <SkeletonAgents />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Agent Activity</h1>
          <p className="text-slate-400 mt-1">Review agent runs and filter by incident or agent role.</p>
        </div>
        <div className="text-sm text-slate-400">{agentRuns.length} total runs</div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search by run ID, incident, or summary"
          className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
        />
        <div className="grid grid-cols-2 gap-3">
          <select
            value={agentFilter}
            onChange={(event) => setAgentFilter(event.target.value)}
            className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100"
          >
            {agentOptions.map((option) => (
              <option key={option} value={option}>
                {option === "ALL" ? "All agents" : option}
              </option>
            ))}
          </select>
          <select
            value={incidentFilter}
            onChange={(event) => setIncidentFilter(event.target.value)}
            className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100"
          >
            {incidentOptions.map((option) => (
              <option key={option} value={option}>
                {option === "ALL" ? "All incidents" : option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredRuns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 p-8 text-center text-slate-400">
          No agent runs match your query.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRuns.map((run) => (
            <div key={run.runId} className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Run {run.runId}</h3>
                  <p className="text-slate-400 text-sm">Incident: {run.incidentId} — {incidentTitleById.get(run.incidentId) ?? "Unknown incident"}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <AgentBadge agent={run.agent} />
                  <StatusBadge status={run.status} />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-3 mt-4 text-sm text-slate-300">
                <div>
                  <div className="text-slate-500">Started</div>
                  <div className="font-mono mt-1">{new Date(run.startedAt).toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-500">Ended</div>
                  <div className="font-mono mt-1">{new Date(run.endedAt).toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-500">Duration</div>
                  <div className="font-mono mt-1">{Math.round((new Date(run.endedAt).getTime() - new Date(run.startedAt).getTime()) / 1000)}s</div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 mt-4 text-sm leading-6 text-slate-200">
                <div>
                  <div className="text-slate-400">Input summary</div>
                  <p className="mt-1">{run.inputSummary}</p>
                </div>
                <div>
                  <div className="text-slate-400">Output summary</div>
                  <p className="mt-1">{run.outputSummary}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-400" />
              Agent Summary
            </h3>
            <p className="text-slate-400 text-sm">Run counts by agent across the seed dataset.</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 mt-6">
          {agentOptions.slice(1).map((agent) => {
            const count = agentRuns.filter((run) => run.agent === agent).length;
            const successCount = agentRuns.filter((run) => run.agent === agent && run.status === "success").length;
            return (
              <div key={agent} className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 text-center">
                <div className="text-2xl font-bold text-blue-400">{count}</div>
                <div className="text-xs text-slate-400 mt-1">{agent.replace("Agent", "").replace(/([A-Z])/g, " $1").trim()}</div>
                <div className="text-xs text-green-400 mt-1">{successCount}/{count} success</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
