import { Link, useLocation } from "react-router-dom";
import { Shield, AlertTriangle, FileText, Users, BarChart3, Zap } from "lucide-react";

const navItems = [
  { path: "/incidents", label: "Incidents", icon: AlertTriangle },
  { path: "/reports", label: "Reports", icon: FileText },
  { path: "/agents", label: "Agents", icon: Users },
  { path: "/metrics", label: "Metrics", icon: BarChart3 },
  { path: "/automation", label: "Automation", icon: Zap },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Sidebar */}
      <div className="fixed left-0 top-0 h-full w-64 bg-slate-950/60 backdrop-blur border-r border-slate-800 rounded-r-2xl shadow-lg">
        <div className="p-6">
          <div className="flex items-center gap-2 mb-8">
            <Shield className="w-8 h-8 text-blue-400" />
            <h1 className="text-xl font-bold">SOC Dashboard</h1>
          </div>
          <nav className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl transition-colors ${
                    isActive
                      ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
                      : "hover:bg-slate-800/50 text-slate-300"
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main content */}
      <div className="ml-64">
        {/* Topbar */}
        <div className="bg-slate-950/60 backdrop-blur border-b border-slate-800 rounded-b-2xl shadow-lg px-6 py-4">
          <h2 className="text-lg font-semibold">
            {navItems.find(item => item.path === location.pathname)?.label || "Dashboard"}
          </h2>
        </div>

        {/* Page content */}
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
}