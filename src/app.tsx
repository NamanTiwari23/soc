import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import IncidentsPage from "./pages/IncidentsPage";
import IncidentDetailPage from "./pages/IncidentDetailPage";
import ReportsPage from "./pages/ReportsPage";
import AgentsPage from "./pages/AgentsPage";
import MetricsPage from "./pages/MetricsPage";
import AutomationPage from "./pages/AutomationPage";

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/incidents" replace />} />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route path="/incidents/:id" element={<IncidentDetailPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/agents" element={<AgentsPage />} />
        <Route path="/metrics" element={<MetricsPage />} />
        <Route path="/automation" element={<AutomationPage />} />
        <Route path="*" element={<div className="p-6">Not found</div>} />
      </Routes>
    </Layout>
  );
}