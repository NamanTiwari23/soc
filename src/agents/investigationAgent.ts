import type { Incident, AgentRun } from "../types/soc";

export function runInvestigationAgent(incident: Incident): { updatedIncident?: Partial<Incident>; agentRun: AgentRun } {
  const runId = `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const startedAt = new Date().toISOString();
  const inputSummary = `Investigating incident ${incident.incidentId} of type ${incident.attackType}`;

  let updatedIncident: Partial<Incident> | undefined;
  let outputSummary = "No additional evidence found.";

  if (incident.timeline.length < 5) {
    const newEvents = [];
    if (incident.attackType === "SSH Brute Force") {
      newEvents.push(
        { ts: new Date(Date.now() - 11 * 60 * 60 * 1000).toISOString(), source: "auth.log", message: "Failed password for svc-web from 203.0.113.45", highlight: false },
        { ts: new Date(Date.now() - 10.5 * 60 * 60 * 1000).toISOString(), source: "auth.log", message: "Failed password for svc-web from 203.0.113.45", highlight: false }
      );
    } else if (incident.attackType === "Phishing") {
      newEvents.push(
        { ts: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), source: "email.log", message: "Email from suspicious domain received", highlight: false }
      );
    }
    // Add more based on attackType
    if (newEvents.length > 0) {
      updatedIncident = { timeline: [...incident.timeline, ...newEvents] };
      outputSummary = `Added ${newEvents.length} new timeline events.`;
    }
  }

  const endedAt = new Date().toISOString();
  const agentRun: AgentRun = {
    runId,
    incidentId: incident.incidentId,
    agent: "InvestigationAgent",
    startedAt,
    endedAt,
    status: "completed",
    inputSummary,
    outputSummary,
  };

  return { updatedIncident, agentRun };
}