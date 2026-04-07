import type { Incident, AgentRun, Report } from "../types/soc";

export function runReportAgent(incident: Incident): { updatedReport?: Report; agentRun: AgentRun } {
  const runId = `run-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const startedAt = new Date().toISOString();
  const inputSummary = `Generating report for incident ${incident.incidentId}`;

  const executiveSummary = `Incident ${incident.incidentId}: ${incident.title}. Severity: ${incident.severity}, Confidence: ${(incident.confidence * 100).toFixed(0)}%. Classification: ${incident.decision?.classification || 'unknown'}.`;

  const technicalSummary = `Attack Type: ${incident.attackType}. Primary: ${incident.primary.user}@${incident.primary.host} from ${incident.primary.sourceIp}. Artifacts: ${incident.artifacts.map(a => `${a.type}:${a.value}`).join(', ')}. Timeline: ${incident.timeline.length} events. MITRE: ${incident.mitre.map(m => `${m.technique}`).join(', ')}. Decision: ${incident.decision ? JSON.stringify(incident.decision) : 'None'}.`;

  const generatedAt = new Date().toISOString();
  const report: Report = {
    reportId: `report-${incident.incidentId}`,
    incidentId: incident.incidentId,
    generatedAt,
    createdAt: generatedAt,
    executiveSummary,
    technicalSummary,
    mitre: incident.mitre,
    keyArtifacts: incident.artifacts,
    timeline: incident.timeline,
    decision: incident.decision,
  };

  const outputSummary = "Report generated.";

  const endedAt = new Date().toISOString();
  const agentRun: AgentRun = {
    runId,
    incidentId: incident.incidentId,
    agent: "ReportAgent",
    startedAt,
    endedAt,
    status: "completed",
    inputSummary,
    outputSummary,
  };

  return { updatedReport: report, agentRun };
}