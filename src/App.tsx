import React, { useEffect, useState } from 'react';
import { Menu, Radar, ShieldCheck } from 'lucide-react';
import { CyberBackground } from './components/CyberBackground';
import { DashboardSkeleton } from './components/LoadingSkeleton';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { VexoraLogo } from './components/VexoraLogo';
import { VexoraProvider, useVexora } from './context/VexoraContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { FindingsPage } from './pages/FindingsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ScanHistoryPage } from './pages/ScanHistoryPage';
import { ScannerPage } from './pages/ScannerPage';
import { SettingsPage } from './pages/SettingsPage';

const AppShell: React.FC = () => {
  const { activePage, setActivePage, settings, findings } = useVexora();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [hydrating, setHydrating] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setHydrating(false), 260);
    return () => clearTimeout(timer);
  }, []);

  const activeAlerts = findings.filter(
    (f) => (f.severity === 'Critical' || f.severity === 'High') && f.status !== 'Resolved'
  ).length;

  const renderPage = () => {
    if (hydrating) return <DashboardSkeleton />;

    switch (activePage) {
      case 'overview':
        return <DashboardPage />;
      case 'scanner':
        return <ScannerPage />;
      case 'history':
        return <ScanHistoryPage />;
      case 'vulnerabilities':
        return <FindingsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="relative min-h-screen flex text-slate-100">
      <CyberBackground />

      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-30 h-20 border-b border-sky-300/10 bg-[#050b1a]/75 backdrop-blur-xl px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-sky-300/15 bg-white/[0.04] p-2 text-slate-300 hover:text-white"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="lg:hidden">
              <VexoraLogo size={32} showWordmark />
            </div>
            <div className="hidden lg:flex items-center gap-2.5 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-cyan-300" />
              <span>Authorized Lab & Localhost Posture Monitoring</span>
              <span className="text-slate-600">•</span>
              <span className="font-mono-code text-cyan-300/90">v2.4.0</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActivePage('vulnerabilities')}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-sky-300/15 bg-white/[0.03] hover:border-cyan-400/35 px-3 py-1.5 text-xs text-slate-300 transition-colors"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  activeAlerts > 0 ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
                }`}
              />
              <span>{activeAlerts} Priority Findings</span>
            </button>

            {activePage !== 'scanner' && (
              <button
                type="button"
                onClick={() => setActivePage('scanner')}
                className="vx-glow-btn rounded-xl px-3.5 py-2 text-xs inline-flex items-center gap-1.5"
              >
                <Radar className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quick Scan</span>
                <span className="sm:hidden">Scan</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActivePage('settings')}
              title={settings.profile.fullName}
              className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan-400/25 to-violet-500/25 border border-cyan-300/35 flex items-center justify-center font-display text-xs font-bold text-white hover:border-cyan-300 transition-colors"
            >
              {settings.profile.fullName
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 max-w-[1440px] w-full mx-auto">
          {renderPage()}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <VexoraProvider>
      <AppShell />
    </VexoraProvider>
  );
}

export default App;
