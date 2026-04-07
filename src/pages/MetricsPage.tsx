import { useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts";
import { useSocStore } from "../store/useSocStore";

export default function MetricsPage() {
  const {
    state: { loaded, incidents, agentRuns },
  } = useSocStore();

  const severityData = useMemo(
    () => [
      { name: "Low", value: incidents.filter((i) => i.severity === "Low").length, color: "#10b981" },
      { name: "Medium", value: incidents.filter((i) => i.severity === "Medium").length, color: "#f59e0b" },
      { name: "High", value: incidents.filter((i) => i.severity === "High").length, color: "#f97316" },
      { name: "Critical", value: incidents.filter((i) => i.severity === "Critical").length, color: "#ef4444" },
    ],
    [incidents]
  );

  const statusData = useMemo(
    () => [
      { name: "NEW", value: incidents.filter((i) => i.status === "NEW").length, color: "#3b82f6" },
      { name: "INVESTIGATING", value: incidents.filter((i) => i.status === "INVESTIGATING").length, color: "#8b5cf6" },
      { name: "DECIDED", value: incidents.filter((i) => i.status === "DECIDED").length, color: "#6366f1" },
      { name: "CLOSED", value: incidents.filter((i) => i.status === "CLOSED").length, color: "#6b7280" },
    ],
    [incidents]
  );

  const timelineData = useMemo(() => {
    const buckets = Array.from({ length: 6 }, (_, index) => {
      const hour = new Date();
      hour.setMinutes(0, 0, 0);
      hour.setSeconds(0, 0);
      hour.setHours(hour.getHours() - (5 - index));
      return {
        time: hour.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        incidents: 0,
        hour: hour.getHours(),
        day: hour.getDate(),
      };
    });

    incidents.forEach((incident) => {
      const created = new Date(incident.createdAt);
      const bucket = buckets.find(
        (bucketData) => bucketData.hour === created.getHours() && bucketData.day === created.getDate()
      );
      if (bucket) {
        bucket.incidents += 1;
      }
    });

    return buckets.map(({ hour, day, ...bucket }) => bucket);
  }, [incidents]);

  const totalIncidents = incidents.length;
  const criticalIncidents = incidents.filter((i) => i.severity === "Critical").length;
  const closedIncidents = incidents.filter((i) => i.status === "CLOSED").length;
  const avgConfidence = incidents.length ? incidents.reduce((sum, incident) => sum + incident.confidence, 0) / incidents.length : 0;

  const confidenceData = useMemo(() => {
    const bins = [
      { name: "0-20%", min: 0, max: 0.2, count: 0 },
      { name: "20-40%", min: 0.2, max: 0.4, count: 0 },
      { name: "40-60%", min: 0.4, max: 0.6, count: 0 },
      { name: "60-80%", min: 0.6, max: 0.8, count: 0 },
      { name: "80-100%", min: 0.8, max: 1.0, count: 0 },
    ];
    incidents.forEach((i) => {
      const bin = bins.find(b => i.confidence >= b.min && i.confidence < b.max);
      if (bin) bin.count++;
    });
    return bins;
  }, [incidents]);

  const avgTimeToDecision = useMemo(() => {
    const times = incidents.map((i) => {
      const decisionRun = agentRuns.find(r => r.incidentId === i.incidentId && r.agent === "DecisionAgent" && r.status === "completed");
      if (decisionRun) {
        return new Date(decisionRun.endedAt).getTime() - new Date(i.createdAt).getTime();
      }
      return null;
    }).filter(t => t !== null) as number[];
    return times.length ? times.reduce((a, b) => a + b, 0) / times.length / 1000 / 60 : 0; // minutes
  }, [incidents, agentRuns]);

  const falsePositiveRate = useMemo(() => {
    const withFeedback = incidents.filter(i => i.feedback);
    const falsePositives = withFeedback.filter(i => i.feedback === "false_positive").length;
    return withFeedback.length ? (falsePositives / withFeedback.length) * 100 : 0;
  }, [incidents]);

  if (!loaded) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 rounded-2xl bg-slate-900/70" />
        <div className="grid gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-24 rounded-2xl bg-slate-900/70" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Metrics Dashboard</h1>
        <p className="text-slate-400 mt-1">Visualize incident trends, severity distribution, and operational confidence.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg text-center">
          <div className="text-3xl font-bold text-blue-400">{totalIncidents}</div>
          <div className="text-sm text-slate-400 mt-2">Total Incidents</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg text-center">
          <div className="text-3xl font-bold text-red-400">{criticalIncidents}</div>
          <div className="text-sm text-slate-400 mt-2">Critical Incidents</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg text-center">
          <div className="text-3xl font-bold text-green-400">{closedIncidents}</div>
          <div className="text-sm text-slate-400 mt-2">Resolved Incidents</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg text-center">
          <div className="text-3xl font-bold text-purple-400">{Math.round(avgConfidence * 100)}%</div>
          <div className="text-sm text-slate-400 mt-2">Avg Confidence</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg text-center">
          <div className="text-3xl font-bold text-orange-400">{Math.round(avgTimeToDecision)}m</div>
          <div className="text-sm text-slate-400 mt-2">Avg Time to Decision</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg text-center">
          <div className="text-3xl font-bold text-yellow-400">{Math.round(falsePositiveRate)}%</div>
          <div className="text-sm text-slate-400 mt-2">False Positive Rate</div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
          <h3 className="text-lg font-semibold mb-4">Incidents by Severity</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={severityData} cx="50%" cy="50%" outerRadius={90} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                {severityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  border: "1px solid #334155",
                  borderRadius: "0.5rem",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
          <h3 className="text-lg font-semibold mb-4">Incidents by Status</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  border: "1px solid #334155",
                  borderRadius: "0.5rem",
                }}
              />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
        <h3 className="text-lg font-semibold mb-4">Incident Timeline (Last Hours)</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={timelineData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="time" stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" allowDecimals={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                border: "1px solid #334155",
                borderRadius: "0.5rem",
              }}
            />
            <Line type="monotone" dataKey="incidents" stroke="#10b981" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-6 shadow-lg">
        <h3 className="text-lg font-semibold mb-4">Confidence Distribution</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={confidenceData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="name" stroke="#94a3b8" />
            <YAxis stroke="#94a3b8" />
            <Tooltip
              contentStyle={{
                backgroundColor: "#0f172a",
                border: "1px solid #334155",
                borderRadius: "0.5rem",
              }}
            />
            <Bar dataKey="count" fill="#8b5cf6" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
