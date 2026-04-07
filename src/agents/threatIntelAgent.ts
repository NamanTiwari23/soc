import type { Incident, AgentRun } from "../types/soc";

export function runThreatIntelAgent(incident: Incident): { updatedIncident?: Partial<Incident>; agentRun: AgentRun } {
  const runId = `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const startedAt = new Date().toISOString();
  const inputSummary = `Checking threat intelligence for incident ${incident.incidentId}`;

  let updatedIncident: Partial<Incident> | undefined;
  let outputSummary = "No threats identified.";

  let newConfidence = incident.confidence;
  const maliciousIPs = incident.artifacts.filter(a => a.type === "ip" && a.value.startsWith("203")).length;
  if (maliciousIPs > 0) {
    newConfidence = Math.min(1.0, incident.confidence + 0.1);
    outputSummary = `Identified ${maliciousIPs} malicious IP(s), confidence increased to ${newConfidence.toFixed(2)}.`;
  }

  if (newConfidence !== incident.confidence) {
    updatedIncident = { confidence: newConfidence };
  }

  const endedAt = new Date().toISOString();
  const agentRun: AgentRun = {
    runId,
    incidentId: incident.incidentId,
    agent: "ThreatIntelAgent",
    startedAt,
    endedAt,
    status: "completed",
    inputSummary,
    outputSummary,
  };

  return { updatedIncident, agentRun };
}