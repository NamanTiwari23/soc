import type { Incident, AgentRun } from "../types/soc";

export function runResponseAgent(incident: Incident, action: string): { agentRun: AgentRun } {
  const runId = `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const startedAt = new Date().toISOString();
  const inputSummary = `Executing response action: ${action} for incident ${incident.incidentId}`;

  let outputSummary = `Action "${action}" executed successfully.`;

  // Simulate the action
  if (action.includes("disable user")) {
    outputSummary = `User account disabled and access revoked.`;
  } else if (action.includes("isolate host")) {
    outputSummary = `Host isolated from network.`;
  } else if (action.includes("quarantine")) {
    outputSummary = `Host quarantined.`;
  } else {
    outputSummary = `Action "${action}" completed.`;
  }

  const endedAt = new Date().toISOString();
  const agentRun: AgentRun = {
    runId,
    incidentId: incident.incidentId,
    agent: "ResponseAgent",
    startedAt,
    endedAt,
    status: "completed",
    inputSummary,
    outputSummary,
  };

  return { agentRun };
}