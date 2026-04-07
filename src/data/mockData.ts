import type { AgentRun, Incident, PlaybookRun, Report } from "../types/soc";

const now = new Date();
const iso = (d: Date) => d.toISOString();
const hoursAgo = (h: number) => iso(new Date(now.getTime() - h * 60 * 60_000));

export const incidents: Incident[] = [
  {
    incidentId: "INC-2026-001",
    title: "SSH brute force and valid account login on web-gateway",
    attackType: "SSH Brute Force",
    status: "DECIDED",
    severity: "High",
    confidence: 0.91,
    createdAt: hoursAgo(12),
    lastUpdatedAt: hoursAgo(8),
    primary: { user: "svc-web", host: "web-gateway", sourceIp: "203.0.113.45" },
    artifacts: [
      { type: "user", value: "svc-web" },
      { type: "host", value: "web-gateway" },
      { type: "ip", value: "203.0.113.45" },
      { type: "process", value: "sshd" }
    ],
    timeline: [
      { ts: hoursAgo(12), source: "auth.log", message: "Failed password for svc-web from 203.0.113.45", highlight: true },
      { ts: hoursAgo(11.8), source: "auth.log", message: "Failed password for svc-web from 203.0.113.45" },
      { ts: hoursAgo(11.7), source: "auth.log", message: "Accepted password for svc-web from 203.0.113.45", highlight: true },
      { ts: hoursAgo(11.5), source: "syslog", message: "Started shell for svc-web", highlight: true }
    ],
    mitre: [
      { tactic: "Credential Access", technique: "T1110 Brute Force", justification: "Multiple failed SSH logins from same external IP." },
      { tactic: "Initial Access", technique: "T1078 Valid Accounts", justification: "Valid account successfully authenticated after brute force attempts." }
    ],
    decision: {
      severity: "High",
      confidence: 0.91,
      classification: "malicious",
      signals: [
        "Repeated login failures from one external IP",
        "Successful login using valid account after brute force",
        "Shell start immediately after authentication"
      ],
      alternativesRejected: [
        "Not legitimate admin access: source IP not in allowlist",
        "Not scheduled maintenance: no ticket or expected change"
      ],
      recommendedActions: [
        { action: "Disable affected account", risk: "high", requiresApproval: true },
        { action: "Isolate web-gateway from external network", risk: "high", requiresApproval: true },
        { action: "Reset credentials and review access logs", risk: "low", requiresApproval: false }
      ]
    },
    reportId: "RPT-001"
  },
  {
    incidentId: "INC-2026-002",
    title: "User reported credential harvesting phishing page",
    attackType: "Phishing",
    status: "INVESTIGATING",
    severity: "Medium",
    confidence: 0.68,
    createdAt: hoursAgo(10),
    lastUpdatedAt: hoursAgo(4),
    primary: { user: "bob", host: "laptop-07", sourceIp: "198.51.100.22" },
    artifacts: [
      { type: "user", value: "bob" },
      { type: "host", value: "laptop-07" },
      { type: "domain", value: "secure-office-login.example" },
      { type: "url", value: "http://secure-office-login.example/signin" }
    ],
    timeline: [
      { ts: hoursAgo(10), source: "mail-gateway", message: "Phishing email delivered to bob@example.com", highlight: true },
      { ts: hoursAgo(9.8), source: "browser", message: "User clicked suspicious link to secure-office-login.example", highlight: true },
      { ts: hoursAgo(9.7), source: "dns", message: "DNS query for secure-office-login.example" }
    ],
    mitre: [
      { tactic: "Initial Access", technique: "T1566 Phishing", justification: "User clicked a credential harvesting link." }
    ],
    decision: {
      severity: "Medium",
      confidence: 0.68,
      classification: "suspicious",
      signals: [
        "Reported phishing email",
        "UX pattern matches credential harvesting page",
        "New lookalike domain observed"
      ],
      alternativesRejected: [
        "Not benign browsing: domain not in whitelist",
        "Not internal auth page: certificate mismatch and URL anomaly"
      ],
      recommendedActions: [
        { action: "Run full credential exposure check", risk: "low", requiresApproval: false },
        { action: "Advise user to reset passwords", risk: "low", requiresApproval: false },
        { action: "Block malicious domain and URL", risk: "low", requiresApproval: false }
      ]
    },
    reportId: "RPT-002"
  },
  {
    incidentId: "INC-2026-003",
    title: "Suspicious PowerShell execution on endpoint",
    attackType: "Suspicious PowerShell",
    status: "INVESTIGATING",
    severity: "High",
    confidence: 0.77,
    createdAt: hoursAgo(6),
    lastUpdatedAt: hoursAgo(2),
    primary: { user: "carol", host: "workstation-12", sourceIp: "192.0.2.10" },
    artifacts: [
      { type: "user", value: "carol" },
      { type: "host", value: "workstation-12" },
      { type: "process", value: "powershell.exe" },
      { type: "domain", value: "updates.example-cdn.net" }
    ],
    timeline: [
      { ts: hoursAgo(6), source: "sysmon", message: "Started PowerShell with encoded command", highlight: true },
      { ts: hoursAgo(5.9), source: "process-monitor", message: "PowerShell spawned network request to updates.example-cdn.net", highlight: true },
      { ts: hoursAgo(5.8), source: "endpoint", message: "Downloaded suspicious payload.exe from remote host" }
    ],
    mitre: [
      { tactic: "Execution", technique: "T1059.001 PowerShell", justification: "Encoded PowerShell launch and network fetch." },
      { tactic: "Command and Control", technique: "T1105 Ingress Tool Transfer", justification: "Payload downloaded from suspicious CDN-like host." }
    ],
    decision: {
      severity: "High",
      confidence: 0.77,
      classification: "malicious",
      signals: [
        "Encoded PowerShell command execution",
        "Network download from high-risk domain",
        "Unusual PowerShell child process activity"
      ],
      alternativesRejected: [
        "Not admin scripting: encoded command not part of normal automation",
        "Not scheduled update: domain does not match approved patch servers"
      ],
      recommendedActions: [
        { action: "Isolate endpoint", risk: "high", requiresApproval: true },
        { action: "Perform forensic capture", risk: "low", requiresApproval: false },
        { action: "Block remote domain and remove payload", risk: "low", requiresApproval: false }
      ]
    },
    reportId: "RPT-003"
  },
  {
    incidentId: "INC-2026-004",
    title: "Malware test signature detected in sandbox environment",
    attackType: "Malware Test",
    status: "CLOSED",
    severity: "Low",
    confidence: 0.55,
    createdAt: hoursAgo(18),
    lastUpdatedAt: hoursAgo(15),
    primary: { user: "sandpit", host: "sandbox-02", sourceIp: "198.51.100.80" },
    artifacts: [
      { type: "host", value: "sandbox-02" },
      { type: "hash", value: "d41d8cd98f00b204e9800998ecf8427e" },
      { type: "process", value: "malware-sim.exe" },
      { type: "ip", value: "198.51.100.80" }
    ],
    timeline: [
      { ts: hoursAgo(18), source: "sandbox", message: "Submitted test file to isolated execution environment", highlight: true },
      { ts: hoursAgo(17.8), source: "sandbox", message: "Detected known benign test signature in payload" },
      { ts: hoursAgo(17.6), source: "attributes", message: "Process exhibited network behavior consistent with lab telemetry" }
    ],
    mitre: [
      { tactic: "Defense Evasion", technique: "T1036 Masquerading", justification: "Test executable resembles legitimate utility in sandbox logs." }
    ],
    decision: {
      severity: "Low",
      confidence: 0.55,
      classification: "benign",
      signals: [
        "Isolated sandbox environment",
        "Known test signature match",
        "No outbound command and control seen"
      ],
      alternativesRejected: [
        "Not live compromise: execution was in controlled sandbox",
        "Not stealthy attack: no persistence behavior observed"
      ],
      recommendedActions: [
        { action: "Mark as lab test activity", risk: "low", requiresApproval: false },
        { action: "Review sandbox artifact retention policy", risk: "low", requiresApproval: false },
        { action: "Close incident after validation", risk: "low", requiresApproval: false }
      ]
    },
    reportId: "RPT-004"
  },
  {
    incidentId: "INC-2026-005",
    title: "Privilege escalation attempt detected on finance server",
    attackType: "Privilege Escalation",
    status: "INVESTIGATING",
    severity: "Critical",
    confidence: 0.84,
    createdAt: hoursAgo(7),
    lastUpdatedAt: hoursAgo(3),
    primary: { user: "dave", host: "fin-srv-01", sourceIp: "192.0.2.22" },
    artifacts: [
      { type: "user", value: "dave" },
      { type: "host", value: "fin-srv-01" },
      { type: "process", value: "psexec.exe" },
      { type: "ip", value: "192.0.2.22" }
    ],
    timeline: [
      { ts: hoursAgo(7), source: "sysmon", message: "Process created: psexec.exe by user dave", highlight: true },
      { ts: hoursAgo(6.8), source: "security", message: "Elevated token granted to dave on fin-srv-01", highlight: true },
      { ts: hoursAgo(6.6), source: "audit", message: "New service creation request observed" }
    ],
    mitre: [
      { tactic: "Privilege Escalation", technique: "T1068 Exploitation for Privilege Escalation", justification: "Unauthorized elevated process creation detected." }
    ],
    decision: {
      severity: "Critical",
      confidence: 0.84,
      classification: "malicious",
      signals: [
        "Unauthorized psexec launch",
        "Elevated token granted without approval",
        "Service change requests immediately after escalation"
      ],
      alternativesRejected: [
        "Not admin automation: no scheduled job context",
        "Not maintenance: no change control ticket exists"
      ],
      recommendedActions: [
        { action: "Quarantine host", risk: "high", requiresApproval: true },
        { action: "Suspend account and rotate credentials", risk: "high", requiresApproval: true },
        { action: "Perform root cause analysis", risk: "low", requiresApproval: false }
      ]
    },
    reportId: "RPT-005"
  },
  {
    incidentId: "INC-2026-006",
    title: "C2 beacon traffic identified from finance workstation",
    attackType: "C2 Beacon",
    status: "NEW",
    severity: "Critical",
    confidence: 0.79,
    createdAt: hoursAgo(3),
    lastUpdatedAt: hoursAgo(1.5),
    primary: { user: "eve", host: "fin-workstation-03", sourceIp: "203.0.113.100" },
    artifacts: [
      { type: "user", value: "eve" },
      { type: "host", value: "fin-workstation-03" },
      { type: "ip", value: "203.0.113.100" },
      { type: "domain", value: "api.suspiciouschan.net" }
    ],
    timeline: [
      { ts: hoursAgo(3), source: "network", message: "Detected repeated outbound beacon to api.suspiciouschan.net", highlight: true },
      { ts: hoursAgo(2.8), source: "dns", message: "DNS lookup for api.suspiciouschan.net", highlight: true },
      { ts: hoursAgo(2.6), source: "proxy", message: "HTTP POST to remote C2 endpoint" }
    ],
    mitre: [
      { tactic: "Command and Control", technique: "T1071.001 Web Protocols", justification: "Beacon traffic over HTTP to suspicious domain." },
      { tactic: "Command and Control", technique: "T1095 Non-Application Layer Protocol", justification: "Non-standard beaconing pattern observed." }
    ],
    decision: {
      severity: "Critical",
      confidence: 0.79,
      classification: "malicious",
      signals: [
        "Repeated outbound beacon requests",
        "Suspicious remote domain not seen in baseline",
        "Proxy POST to C2-style endpoint"
      ],
      alternativesRejected: [
        "Not legitimate update traffic: domain not registered to vendor",
        "Not internal telemetry: pattern not matching corporate services"
      ],
      recommendedActions: [
        { action: "Block C2 domain", risk: "low", requiresApproval: false },
        { action: "Investigate host compromise vector", risk: "low", requiresApproval: false },
        { action: "Collect network and endpoint forensic artifacts", risk: "low", requiresApproval: false }
      ]
    },
    reportId: "RPT-006"
  }
];

export const reports: Report[] = [
  {
    reportId: "RPT-001",
    incidentId: "INC-2026-001",
    generatedAt: hoursAgo(8),
    createdAt: hoursAgo(8),
    executiveSummary:
      "A high-confidence SSH brute force attack reached a valid account on web-gateway, and the attacker established shell access immediately after authentication.",
    technicalSummary:
      "Auth logs demonstrate repeated failed SSH attempts from 203.0.113.45 followed by a successful login. A shell session started within minutes, matching known brute force intrusion patterns.",
    mitre: incidents[0].mitre,
    keyArtifacts: incidents[0].artifacts,
    timeline: incidents[0].timeline,
    decision: incidents[0].decision
  },
  {
    reportId: "RPT-002",
    incidentId: "INC-2026-002",
    generatedAt: hoursAgo(4),
    createdAt: hoursAgo(4),
    executiveSummary:
      "A potentially malicious phishing link was clicked by an internal user; further validation is required to determine credential exposure and downstream persistence.",
    technicalSummary:
      "Mail gateway, browser, and DNS telemetry all correlate to a lookalike credential harvesting domain, with the user navigating to the suspicious URL from an email.",
    mitre: incidents[1].mitre,
    keyArtifacts: incidents[1].artifacts,
    timeline: incidents[1].timeline,
    decision: incidents[1].decision
  },
  {
    reportId: "RPT-003",
    incidentId: "INC-2026-003",
    generatedAt: hoursAgo(2),
    createdAt: hoursAgo(2),
    executiveSummary:
      "Suspicious PowerShell execution occurred on an endpoint and downloaded a payload from a high-risk domain, indicating likely malicious activity.",
    technicalSummary:
      "Endpoint telemetry captured encoded PowerShell, network fetches to updates.example-cdn.net, and a suspicious payload download, consistent with command-and-control staging.",
    mitre: incidents[2].mitre,
    keyArtifacts: incidents[2].artifacts,
    timeline: incidents[2].timeline,
    decision: incidents[2].decision
  },
  {
    reportId: "RPT-004",
    incidentId: "INC-2026-004",
    generatedAt: hoursAgo(15),
    createdAt: hoursAgo(15),
    executiveSummary:
      "A malware test file executed in a sandbox environment and matched a known benign signature, so the incident was reviewed as non-threatening.",
    technicalSummary:
      "Sandbox telemetry generated a benign signature alert and no persistence behavior was detected. The event remains contained within the isolated environment.",
    mitre: incidents[3].mitre,
    keyArtifacts: incidents[3].artifacts,
    timeline: incidents[3].timeline,
    decision: incidents[3].decision
  },
  {
    reportId: "RPT-005",
    incidentId: "INC-2026-005",
    generatedAt: hoursAgo(3),
    createdAt: hoursAgo(3),
    executiveSummary:
      "A privilege escalation attempt on finance infrastructure was observed, and the event is being investigated as a critical security incident.",
    technicalSummary:
      "Unauthorized psexec execution and elevated token creation were observed on fin-srv-01, suggesting an attempted escalation to higher privileges.",
    mitre: incidents[4].mitre,
    keyArtifacts: incidents[4].artifacts,
    timeline: incidents[4].timeline,
    decision: incidents[4].decision
  },
  {
    reportId: "RPT-006",
    incidentId: "INC-2026-006",
    generatedAt: hoursAgo(1.5),
    createdAt: hoursAgo(1.5),
    executiveSummary:
      "Beacon traffic from a finance workstation to a suspicious remote endpoint was detected, indicating likely command-and-control activity.",
    technicalSummary:
      "Network and DNS telemetry show repeated outbound HTTP beaconing to api.suspiciouschan.net, consistent with C2 beacon behavior.",
    mitre: incidents[5].mitre,
    keyArtifacts: incidents[5].artifacts,
    timeline: incidents[5].timeline,
    decision: incidents[5].decision
  }
];

export const agentRuns: AgentRun[] = [
  { runId: "RUN-1001", incidentId: "INC-2026-001", agent: "InvestigationAgent", startedAt: hoursAgo(11.9), endedAt: hoursAgo(11.8), status: "success", inputSummary: "Collected SSH auth and process logs for web-gateway.", outputSummary: "Confirmed brute force pattern and successful valid login." },
  { runId: "RUN-1002", incidentId: "INC-2026-001", agent: "DecisionAgent", startedAt: hoursAgo(11.7), endedAt: hoursAgo(11.65), status: "success", inputSummary: "Evaluated auth and shell activity signals.", outputSummary: "Marked incident malicious with 91% confidence." },
  { runId: "RUN-1003", incidentId: "INC-2026-002", agent: "Orchestrator", startedAt: hoursAgo(9.9), endedAt: hoursAgo(9.85), status: "success", inputSummary: "Triggered phishing investigation flow.", outputSummary: "Queued browser and DNS artifact enrichment." },
  { runId: "RUN-1004", incidentId: "INC-2026-002", agent: "ThreatIntelAgent", startedAt: hoursAgo(9.7), endedAt: hoursAgo(9.6), status: "success", inputSummary: "Enriched suspicious domain reputation.", outputSummary: "Identified lookalike credential harvesting domain." },
  { runId: "RUN-1005", incidentId: "INC-2026-003", agent: "InvestigationAgent", startedAt: hoursAgo(5.95), endedAt: hoursAgo(5.9), status: "success", inputSummary: "Gathered PowerShell and network telemetry.", outputSummary: "Found remote payload fetch and encoded command execution." },
  { runId: "RUN-1006", incidentId: "INC-2026-003", agent: "DecisionAgent", startedAt: hoursAgo(5.85), endedAt: hoursAgo(5.82), status: "success", inputSummary: "Analyzed execution and network signals.", outputSummary: "Classified as malicious with 77% confidence." },
  { runId: "RUN-1007", incidentId: "INC-2026-004", agent: "Orchestrator", startedAt: hoursAgo(17.9), endedAt: hoursAgo(17.86), status: "success", inputSummary: "Started sandbox activity review.", outputSummary: "Collected sandbox telemetry and signature information." },
  { runId: "RUN-1008", incidentId: "INC-2026-004", agent: "DecisionAgent", startedAt: hoursAgo(17.8), endedAt: hoursAgo(17.75), status: "success", inputSummary: "Correlated sandbox signature with known lab files.", outputSummary: "Classified as benign test scenario." },
  { runId: "RUN-1009", incidentId: "INC-2026-005", agent: "InvestigationAgent", startedAt: hoursAgo(6.9), endedAt: hoursAgo(6.85), status: "success", inputSummary: "Collected privilege escalation audit events.", outputSummary: "Detected psexec launch and token elevation." },
  { runId: "RUN-1010", incidentId: "INC-2026-005", agent: "ThreatIntelAgent", startedAt: hoursAgo(6.8), endedAt: hoursAgo(6.78), status: "success", inputSummary: "Validated suspicious process behavior.", outputSummary: "Confirmed escalation attempt not authorized." },
  { runId: "RUN-1011", incidentId: "INC-2026-006", agent: "Orchestrator", startedAt: hoursAgo(2.95), endedAt: hoursAgo(2.9), status: "success", inputSummary: "Dispatched C2 detection workflow.", outputSummary: "Found repeated beaconing to suspicious domain." },
  { runId: "RUN-1012", incidentId: "INC-2026-006", agent: "ThreatIntelAgent", startedAt: hoursAgo(2.85), endedAt: hoursAgo(2.8), status: "success", inputSummary: "Checked domain reputation and TLS behavior.", outputSummary: "Flagged remote host as high-risk C2." },
  { runId: "RUN-1013", incidentId: "INC-2026-001", agent: "ResponseAgent", startedAt: hoursAgo(11.6), endedAt: hoursAgo(11.55), status: "success", inputSummary: "Prepared host isolation recommendation.", outputSummary: "Suggested network containment and credential reset." },
  { runId: "RUN-1014", incidentId: "INC-2026-002", agent: "ResponseAgent", startedAt: hoursAgo(9.5), endedAt: hoursAgo(9.45), status: "success", inputSummary: "Prepared phishing containment actions.", outputSummary: "Recommended domain block and user alert." },
  { runId: "RUN-1015", incidentId: "INC-2026-003", agent: "ReportAgent", startedAt: hoursAgo(5.8), endedAt: hoursAgo(5.77), status: "success", inputSummary: "Assembled incident summary for analyst review.", outputSummary: "Generated technical and executive report details." },
  { runId: "RUN-1016", incidentId: "INC-2026-005", agent: "ReportAgent", startedAt: hoursAgo(6.7), endedAt: hoursAgo(6.65), status: "failed", inputSummary: "Attempted to build escalation report.", outputSummary: "Report generation failed due to data gap in audit logs." },
  { runId: "RUN-1017", incidentId: "INC-2026-006", agent: "InvestigationAgent", startedAt: hoursAgo(2.7), endedAt: hoursAgo(2.65), status: "success", inputSummary: "Reviewed outbound proxy connections.", outputSummary: "Confirmed beaconing cadence and compromised workstation." },
  { runId: "RUN-1018", incidentId: "INC-2026-001", agent: "ThreatIntelAgent", startedAt: hoursAgo(11.5), endedAt: hoursAgo(11.45), status: "success", inputSummary: "Cross-referenced source IP against threat feeds.", outputSummary: "Matched IP to known brute force cluster." },
  { runId: "RUN-1019", incidentId: "INC-2026-002", agent: "DecisionAgent", startedAt: hoursAgo(9.4), endedAt: hoursAgo(9.35), status: "success", inputSummary: "Analyzed phishing evidence and domain reputation.", outputSummary: "Classified incident suspicious with 68% confidence." },
  { runId: "RUN-1020", incidentId: "INC-2026-004", agent: "ResponseAgent", startedAt: hoursAgo(17.7), endedAt: hoursAgo(17.65), status: "success", inputSummary: "Reviewed sandbox containment status.", outputSummary: "Validated sandbox isolation and closed test incident." },
  { runId: "RUN-1021", incidentId: "INC-2026-005", agent: "DecisionAgent", startedAt: hoursAgo(6.6), endedAt: hoursAgo(6.55), status: "success", inputSummary: "Aggregated privilege escalation signals.", outputSummary: "Marked incident critical and recommended immediate action." },
  { runId: "RUN-1022", incidentId: "INC-2026-006", agent: "ResponseAgent", startedAt: hoursAgo(2.5), endedAt: hoursAgo(2.45), status: "success", inputSummary: "Outlined C2 containment playbook.", outputSummary: "Suggested block list update and workstation quarantine." }
];

export const playbookRuns: PlaybookRun[] = [
  { runId: "PLAY-001", incidentId: "INC-2026-001", playbookName: "SSH Brute Force Containment", startedAt: hoursAgo(11.8), endedAt: hoursAgo(11.4), status: "success", steps: ["Collect logs", "Quarantine host", "Reset creds"], summary: "Completed containment and account reset guidance.", actionsTaken: ["Collect logs", "Quarantine host", "Reset creds"] },
  { runId: "PLAY-002", incidentId: "INC-2026-002", playbookName: "Phishing Response", startedAt: hoursAgo(9.8), endedAt: hoursAgo(9.4), status: "success", steps: ["Capture phishing URL", "Block domain", "Notify user"], summary: "Blocked suspicious domain and advised user.", actionsTaken: ["Capture phishing URL", "Block domain", "Notify user"] },
  { runId: "PLAY-003", incidentId: "INC-2026-003", playbookName: "Malicious PowerShell Remediation", startedAt: hoursAgo(5.9), endedAt: hoursAgo(5.6), status: "success", steps: ["Isolate endpoint", "Remove payload", "Patch host"], summary: "Endpoint isolated and suspicious payload removed.", actionsTaken: ["Isolate endpoint", "Remove payload", "Patch host"] },
  { runId: "PLAY-004", incidentId: "INC-2026-004", playbookName: "Sandbox Review", startedAt: hoursAgo(17.8), endedAt: hoursAgo(17.5), status: "success", steps: ["Review test signature", "Confirm lab activity"], summary: "Validated sandbox test and closed the ticket.", actionsTaken: ["Review test signature", "Confirm lab activity"] },
  { runId: "PLAY-005", incidentId: "INC-2026-005", playbookName: "Privilege Escalation Containment", startedAt: hoursAgo(6.7), endedAt: hoursAgo(6.3), status: "pending", steps: ["Collect audit data", "Quarantine host"], summary: "Playbook started and waiting on analyst review.", actionsTaken: ["Collect audit data", "Quarantine host"] },
  { runId: "PLAY-006", incidentId: "INC-2026-006", playbookName: "C2 Beacon Containment", startedAt: hoursAgo(2.9), endedAt: hoursAgo(2.5), status: "success", steps: ["Block C2 domain", "Investigate host", "Capture traffic"], summary: "C2 endpoint blocked and workstation flagged.", actionsTaken: ["Block C2 domain", "Investigate host", "Capture traffic"] },
  { runId: "PLAY-007", incidentId: "INC-2026-001", playbookName: "Credential Cleanup", startedAt: hoursAgo(11.4), endedAt: hoursAgo(11.1), status: "success", steps: ["Reset credentials", "Review access logs"], summary: "Credentials reset and review initiated.", actionsTaken: ["Reset credentials", "Review access logs"] },
  { runId: "PLAY-008", incidentId: "INC-2026-002", playbookName: "User Awareness Reminder", startedAt: hoursAgo(9.3), endedAt: hoursAgo(9.1), status: "success", steps: ["Notify user", "Send security reminder"], summary: "User notified and phishing awareness shared.", actionsTaken: ["Notify user", "Send security reminder"] },
  { runId: "PLAY-009", incidentId: "INC-2026-003", playbookName: "Endpoint Forensics", startedAt: hoursAgo(5.6), endedAt: hoursAgo(5.4), status: "failed", steps: ["Capture memory", "Collect artifacts"], summary: "Forensics attempt failed due to locked endpoint.", actionsTaken: ["Capture memory", "Collect artifacts"] },
  { runId: "PLAY-010", incidentId: "INC-2026-005", playbookName: "Critical Event Escalation", startedAt: hoursAgo(6.2), endedAt: hoursAgo(6.0), status: "skipped", steps: ["Escalate to SOC manager"], summary: "Escalation deferred pending more evidence.", actionsTaken: ["Escalate to SOC manager"] }
];

export const initialSocData = {
  incidents,
  reports,
  agentRuns,
  playbookRuns,
};