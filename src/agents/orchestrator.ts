import type { Incident, AgentRun } from "../types/soc";

export function runOrchestratorAgent(incident: Incident): { updatedIncident?: Partial<Incident>; agentRun: AgentRun } {
  const runId = `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const startedAt = new Date().toISOString();
  const inputSummary = `Orchestrating pipeline for incident ${incident.incidentId}`;

  const outputSummary = "Pipeline initiated.";

  const endedAt = new Date().toISOString();
  const agentRun: AgentRun = {
    runId,
    incidentId: incident.incidentId,
    agent: "OrchestratorAgent",
    startedAt,
    endedAt,
    status: "completed",
    inputSummary,
    outputSummary,
  };

  return { agentRun };
}