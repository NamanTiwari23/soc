export type Severity = "Low" | "Medium" | "High" | "Critical";
export type IncidentStatus = "NEW" | "INVESTIGATING" | "DECIDED" | "CLOSED";
export type FeedbackState = "correct" | "false_positive";
export type ArtifactType = "ip" | "user" | "host" | "domain" | "hash" | "process" | "url";

export type Artifact = {
  type: ArtifactType;
  value: string;
  label?: string;
};

export type EvidenceEvent = {
  ts: string;
  source: string;
  message: string;
  highlight?: boolean;
};

export type MitreMapping = {
  tactic: string;
  technique: string;
  justification: string;
};

export type DecisionTrace = {
  severity: Severity;
  confidence: number;
  classification: "benign" | "suspicious" | "malicious" | "unknown";
  signals: string[];
  alternativesRejected: string[];
  recommendedActions: Array<{ action: string; risk: "low" | "high"; requiresApproval: boolean }>;
};

export type Report = {
  reportId: string;
  incidentId: string;
  generatedAt: string;
  createdAt: string;
  executiveSummary: string;
  technicalSummary: string;
  mitre: MitreMapping[];
  keyArtifacts: Artifact[];
  timeline: EvidenceEvent[];
  decision: DecisionTrace;
};

export type AgentRun = {
  runId: string;
  incidentId: string;
  agent: "Orchestrator" | "OrchestratorAgent" | "InvestigationAgent" | "ThreatIntelAgent" | "DecisionAgent" | "ResponseAgent" | "ReportAgent";
  startedAt: string;
  endedAt: string;
  status: "success" | "failed" | "completed";
  inputSummary: string;
  outputSummary: string;
};

export type PlaybookRun = {
  runId: string;
  incidentId: string;
  playbookName: string;
  startedAt: string;
  endedAt: string;
  status: "pending" | "pending_approval" | "completed" | "rejected" | "success" | "failed" | "skipped";
  steps: string[];
  summary: string;
  actionsTaken: string[];
};

export type Incident = {
  incidentId: string;
  title: string;
  attackType: string;
  status: IncidentStatus;
  severity: Severity;
  confidence: number;
  createdAt: string;
  lastUpdatedAt: string;
  primary: {
    user?: string;
    host?: string;
    sourceIp?: string;
  };
  artifacts: Artifact[];
  timeline: EvidenceEvent[];
  mitre: MitreMapping[];
  decision: DecisionTrace;
  reportId: string;
  feedback?: FeedbackState;
};