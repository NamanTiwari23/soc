import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { load, save } from "../lib/storage";
import { initialSocData } from "../data/mockData";
import type { AgentRun, Incident, IncidentStatus, PlaybookRun, Report, FeedbackState } from "../types/soc";

const STORAGE_KEY = "agentic-soc-dashboard-v1";

export interface SocState {
  loaded: boolean;
  incidents: Incident[];
  reports: Report[];
  agentRuns: AgentRun[];
  playbookRuns: PlaybookRun[];
}

type SocAction =
  | { type: "initialize"; payload: Omit<SocState, "loaded"> }
  | { type: "updateIncidentStatus"; payload: { incidentId: string; status: IncidentStatus } }
  | { type: "updateIncident"; payload: { incidentId: string; updates: Partial<Incident> } }
  | { type: "addAgentRun"; payload: AgentRun }
  | { type: "upsertReport"; payload: Report }
  | { type: "addPlaybookRun"; payload: PlaybookRun }
  | { type: "updatePlaybookRun"; payload: { runId: string; updates: Partial<PlaybookRun> } }
  | { type: "submitFeedback"; payload: { incidentId: string; feedback: FeedbackState } };

const initialState: SocState = {
  loaded: false,
  incidents: [],
  reports: [],
  agentRuns: [],
  playbookRuns: [],
};

function socReducer(state: SocState, action: SocAction): SocState {
  switch (action.type) {
    case "initialize":
      return { loaded: true, ...action.payload };
    case "updateIncidentStatus":
      return {
        ...state,
        incidents: state.incidents.map((incident) =>
          incident.incidentId === action.payload.incidentId
            ? { ...incident, status: action.payload.status, lastUpdatedAt: new Date().toISOString() }
            : incident
        ),
      };
    case "updateIncident":
      return {
        ...state,
        incidents: state.incidents.map((incident) =>
          incident.incidentId === action.payload.incidentId
            ? { ...incident, ...action.payload.updates, lastUpdatedAt: new Date().toISOString() }
            : incident
        ),
      };
    case "addAgentRun":
      return { ...state, agentRuns: [action.payload, ...state.agentRuns] };
    case "upsertReport": {
      const existingIndex = state.reports.findIndex((report) => report.reportId === action.payload.reportId);
      const reports = existingIndex >= 0 ? [...state.reports] : [action.payload, ...state.reports];
      if (existingIndex >= 0) {
        reports[existingIndex] = action.payload;
      }
      return { ...state, reports };
    }
    case "addPlaybookRun":
      return { ...state, playbookRuns: [action.payload, ...state.playbookRuns] };
    case "updatePlaybookRun":
      return {
        ...state,
        playbookRuns: state.playbookRuns.map((run) =>
          run.runId === action.payload.runId
            ? { ...run, ...action.payload.updates }
            : run
        ),
      };
    case "submitFeedback":
      return {
        ...state,
        incidents: state.incidents.map((incident) =>
          incident.incidentId === action.payload.incidentId
            ? { ...incident, feedback: action.payload.feedback, lastUpdatedAt: new Date().toISOString() }
            : incident
        ),
      };
    default:
      return state;
  }
}

const SocContext = createContext<{
  state: SocState;
  getIncidentById: (id: string) => Incident | undefined;
  updateIncidentStatus: (incidentId: string, status: IncidentStatus) => void;
  updateIncident: (incidentId: string, updates: Partial<Incident>) => void;
  addAgentRun: (run: AgentRun) => void;
  upsertReport: (report: Report) => void;
  addPlaybookRun: (run: PlaybookRun) => void;
  updatePlaybookRun: (runId: string, updates: Partial<PlaybookRun>) => void;
  submitFeedback: (incidentId: string, feedback: FeedbackState) => void;
} | null>(null);

export function SocProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(socReducer, initialState);

  useEffect(() => {
    const saved = load<Pick<SocState, "incidents" | "reports" | "agentRuns" | "playbookRuns"> | null>(STORAGE_KEY, null);
    if (saved && saved.incidents?.length) {
      const migratedReports = (saved.reports ?? []).map((report) => ({
        ...report,
        createdAt: report.createdAt ?? report.generatedAt,
        decision: report.decision ?? {
          severity: "Low",
          confidence: 0,
          classification: "unknown",
          signals: [],
          alternativesRejected: [],
          recommendedActions: [],
        },
      }));

      const migratedPlaybookRuns = (saved.playbookRuns ?? []).map((run) => ({
        ...run,
        playbookName: run.playbookName ?? (run as any).playbook ?? "Unknown playbook",
        actionsTaken: Array.isArray(run.actionsTaken)
          ? run.actionsTaken
          : Array.isArray((run as any).steps)
          ? (run as any).steps
          : [],
      }));

      dispatch({ type: "initialize", payload: { ...saved, reports: migratedReports, playbookRuns: migratedPlaybookRuns } });
      return;
    }

    dispatch({ type: "initialize", payload: initialSocData });
    save(STORAGE_KEY, initialSocData);
  }, []);

  useEffect(() => {
    if (!state.loaded) return;
    save(STORAGE_KEY, {
      incidents: state.incidents,
      reports: state.reports,
      agentRuns: state.agentRuns,
      playbookRuns: state.playbookRuns,
    });
  }, [state.loaded, state.incidents, state.reports, state.agentRuns, state.playbookRuns]);

  const getIncidentById = useCallback(
    (id: string) => state.incidents.find((incident) => incident.incidentId === id),
    [state.incidents]
  );

  const updateIncidentStatus = useCallback((incidentId: string, status: IncidentStatus) => {
    dispatch({ type: "updateIncidentStatus", payload: { incidentId, status } });
  }, []);

  const updateIncident = useCallback((incidentId: string, updates: Partial<Incident>) => {
    dispatch({ type: "updateIncident", payload: { incidentId, updates } });
  }, []);

  const addAgentRun = useCallback((run: AgentRun) => {
    dispatch({ type: "addAgentRun", payload: run });
  }, []);

  const upsertReport = useCallback((report: Report) => {
    dispatch({ type: "upsertReport", payload: report });
  }, []);

  const addPlaybookRun = useCallback((run: PlaybookRun) => {
    dispatch({ type: "addPlaybookRun", payload: run });
  }, []);

  const updatePlaybookRun = useCallback((runId: string, updates: Partial<PlaybookRun>) => {
    dispatch({ type: "updatePlaybookRun", payload: { runId, updates } });
  }, []);

  const submitFeedback = useCallback((incidentId: string, feedback: FeedbackState) => {
    dispatch({ type: "submitFeedback", payload: { incidentId, feedback } });
  }, []);

  const value = useMemo(
    () => ({
      state,
      getIncidentById,
      updateIncidentStatus,
      updateIncident,
      addAgentRun,
      upsertReport,
      addPlaybookRun,
      updatePlaybookRun,
      submitFeedback,
    }),
    [state, getIncidentById, updateIncidentStatus, updateIncident, addAgentRun, upsertReport, addPlaybookRun, updatePlaybookRun, submitFeedback]
  );

  return <SocContext.Provider value={value}>{children}</SocContext.Provider>;
}

export function useSocStore() {
  const context = useContext(SocContext);
  if (!context) {
    throw new Error("useSocStore must be used within SocProvider");
  }
  return context;
}
