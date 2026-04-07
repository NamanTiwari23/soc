import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSocStore } from "../store/useSocStore";
import type { IncidentStatus, Severity } from "../types/soc";

const statusOptions: Array<IncidentStatus | "ALL"> = ["ALL", "NEW", "INVESTIGATING", "DECIDED", "CLOSED"];
const severityOptions: Array<Severity | "ALL"> = ["ALL", "Low", "Medium", "High", "Critical"];

function SeverityBadge({ severity }: { severity: Severity }) {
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

function StatusBadge({ status }: { status: IncidentStatus }) {
  const colors = {
    NEW: "bg-blue-600/20 text-blue-400 border-blue-500/30",
    INVESTIGATING: "bg-purple-600/20 text-purple-400 border-purple-500/30",
    DECIDED: "bg-indigo-600/20 text-indigo-400 border-indigo-500/30",
    CLOSED: "bg-gray-600/20 text-gray-400 border-gray-500/30",
  };
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[status]}`}>
      {status}
    </span>
  );
}

function ConfidenceBadge({ confidence }: { confidence: number }) {
  const color = confidence > 0.8 ? "text-green-400" : confidence > 0.6 ? "text-yellow-400" : "text-red-400";
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border border-slate-700 ${color}`}>
      {(confidence * 100).toFixed(0)}%
    </span>
  );
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-4">
      <div className="h-6 w-2/5 rounded bg-slate-800" />
      <div className="h-4 w-1/3 rounded bg-slate-800" />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-4 rounded bg-slate-800" />
        <div className="h-4 rounded bg-slate-800" />
      </div>
      <div className="h-10 rounded bg-slate-800" />
    </div>
  );
}

export default function IncidentsPage() {
  const {
    state: { incidents, loaded },
  } = useSocStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<IncidentStatus | "ALL">("ALL");
  const [severityFilter, setSeverityFilter] = useState<Severity | "ALL">("ALL");
  const [attackTypeFilter, setAttackTypeFilter] = useState("ALL");

  const attackTypeOptions = useMemo(
    () => ["ALL", ...Array.from(new Set(incidents.map((incident) => incident.attackType)))],
    [incidents]
  );

  const filteredIncidents = useMemo(
    () =>
      incidents
        .filter((incident) => {
          const searchValue = searchTerm.trim().toLowerCase();
          const matchesSearch =
            !searchValue ||
            incident.title.toLowerCase().includes(searchValue) ||
            incident.incidentId.toLowerCase().includes(searchValue) ||
            incident.attackType.toLowerCase().includes(searchValue);

          const matchesStatus = statusFilter === "ALL" || incident.status === statusFilter;
          const matchesSeverity = severityFilter === "ALL" || incident.severity === severityFilter;
          const matchesAttackType = attackTypeFilter === "ALL" || incident.attackType === attackTypeFilter;

          return matchesSearch && matchesStatus && matchesSeverity && matchesAttackType;
        })
        .sort((a, b) => new Date(b.lastUpdatedAt).getTime() - new Date(a.lastUpdatedAt).getTime()),
    [incidents, searchTerm, statusFilter, severityFilter, attackTypeFilter]
  );

  if (!loaded) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Incidents</h1>
          <p className="text-slate-400 mt-1">A single source of truth for incident, agent, and report data.</p>
        </div>
        <div className="text-sm text-slate-400">{incidents.length} total incidents</div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-5 shadow-lg">
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search incidents by ID, title, or attack type"
            className="w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as IncidentStatus | "ALL")}
            className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100"
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {option === "ALL" ? "Any status" : option}
              </option>
            ))}
          </select>
          <select
            value={severityFilter}
            onChange={(event) => setSeverityFilter(event.target.value as Severity | "ALL")}
            className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100"
          >
            {severityOptions.map((option) => (
              <option key={option} value={option}>
                {option === "ALL" ? "Any severity" : option}
              </option>
            ))}
          </select>
          <select
            value={attackTypeFilter}
            onChange={(event) => setAttackTypeFilter(event.target.value)}
            className="rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-slate-100"
          >
            {attackTypeOptions.map((option) => (
              <option key={option} value={option}>
                {option === "ALL" ? "Any attack type" : option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredIncidents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 p-8 text-center text-slate-400">
          No incidents match your filters. Adjust your search or clear one of the filters.
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredIncidents.map((incident) => (
            <Link
              key={incident.incidentId}
              to={`/incidents/${incident.incidentId}`}
              className="block bg-slate-950/60 backdrop-blur border border-slate-800 rounded-2xl p-6 shadow-lg hover:bg-slate-900/60 transition-colors"
            >
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <h3 className="text-lg font-semibold mb-1">{incident.title}</h3>
                  <p className="text-slate-400 text-sm">{incident.attackType}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <SeverityBadge severity={incident.severity} />
                  <StatusBadge status={incident.status} />
                  <ConfidenceBadge confidence={incident.confidence} />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 text-sm mt-5">
                <div>
                  <div className="text-slate-500">ID</div>
                  <div className="font-mono mt-1">{incident.incidentId}</div>
                </div>
                <div>
                  <div className="text-slate-500">Last updated</div>
                  <div className="mt-1">{new Date(incident.lastUpdatedAt).toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-slate-500">Primary user</div>
                  <div className="mt-1">{incident.primary.user || "N/A"}</div>
                </div>
                <div>
                  <div className="text-slate-500">Host</div>
                  <div className="mt-1">{incident.primary.host || "N/A"}</div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {incident.artifacts.slice(0, 5).map((artifact, index) => (
                  <span key={index} className="rounded-xl bg-slate-800/50 px-3 py-1 text-xs font-mono">
                    {artifact.type}: {artifact.value}
                  </span>
                ))}
                {incident.artifacts.length > 5 && (
                  <span className="rounded-xl bg-slate-800/50 px-3 py-1 text-xs">
                    +{incident.artifacts.length - 5} more
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
