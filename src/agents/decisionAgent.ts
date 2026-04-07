import type { Incident, AgentRun, Severity } from "../types/soc";

export function runDecisionAgent(incident: Incident): { updatedIncident?: Partial<Incident>; agentRun: AgentRun } {
  const runId = `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const startedAt = new Date().toISOString();
  const inputSummary = `Making decision for incident ${incident.incidentId}`;

  let decision: Incident['decision'];
  let outputSummary = "Decision made.";

  if (incident.attackType === "SSH Brute Force") {
    decision = {
      severity: "High" as Severity,
      confidence: Math.max(incident.confidence, 0.85),
      classification: "malicious",
      signals: ["Multiple failed logins", "Successful login after failures"],
      alternativesRejected: ["Benign user activity"],
      recommendedActions: [
        { action: "Disable user account", risk: "high", requiresApproval: true },
        { action: "Isolate host", risk: "high", requiresApproval: true },
        { action: "Review access logs", risk: "low", requiresApproval: false }
      ]
    };
  } else if (incident.attackType === "Phishing") {
    decision = {
      severity: "Medium" as Severity,
      confidence: Math.max(incident.confidence, 0.75),
      classification: "malicious",
      signals: ["Suspicious email domain", "User interaction"],
      alternativesRejected: ["Legitimate email"],
      recommendedActions: [
        { action: "Block sender domain", risk: "low", requiresApproval: false },
        { action: "Educate user", risk: "low", requiresApproval: false }
      ]
    };
  } else {
    decision = {
      severity: incident.severity,
      confidence: incident.confidence,
      classification: "unknown",
      signals: [],
      alternativesRejected: [],
      recommendedActions: []
    };
  }

  const updatedIncident = { decision };
  outputSummary = `Classified as ${decision.classification} with ${decision.severity} severity.`;

  const endedAt = new Date().toISOString();
  const agentRun: AgentRun = {
    runId,
    incidentId: incident.incidentId,
    agent: "DecisionAgent",
    startedAt,
    endedAt,
    status: "completed",
    inputSummary,
    outputSummary,
  };

  return { updatedIncident, agentRun };
}