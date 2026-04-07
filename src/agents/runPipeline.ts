import type { Incident, AgentRun, Report } from "../types/soc";
import { runOrchestratorAgent } from "./orchestrator";
import { runInvestigationAgent } from "./investigationAgent";
import { runThreatIntelAgent } from "./threatIntelAgent";
import { runDecisionAgent } from "./decisionAgent";
import { runReportAgent } from "./reportAgent";

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function runPipeline(
  incident: Incident,
  onStep?: (step: string, status: "pending" | "running" | "completed", summary: string) => void
): Promise<{
  updatedIncident: Partial<Incident>;
  agentRuns: AgentRun[];
  updatedReport?: Report;
}> {
  let updatedIncident: Partial<Incident> = {};
  const agentRuns: AgentRun[] = [];
  let updatedReport: Report | undefined;

  const steps = [
    { name: "Orchestrator", runner: runOrchestratorAgent },
    { name: "Investigation", runner: runInvestigationAgent },
    { name: "ThreatIntel", runner: runThreatIntelAgent },
    { name: "Decision", runner: runDecisionAgent },
    { name: "Report", runner: runReportAgent },
  ];

  for (const step of steps) {
    onStep?.(step.name, "running", `Starting ${step.name}...`);
    await delay(400 + Math.random() * 500); // 400-900ms

    const result = step.runner(incident);
    agentRuns.push(result.agentRun);

    if ('updatedIncident' in result && result.updatedIncident) {
      updatedIncident = { ...updatedIncident, ...result.updatedIncident };
      incident = { ...incident, ...result.updatedIncident }; // Update for next steps
    }
    if ('updatedReport' in result && result.updatedReport) {
      updatedReport = result.updatedReport;
    }

    onStep?.(step.name, "completed", result.agentRun.outputSummary);
  }

  return { updatedIncident, agentRuns, updatedReport };
}