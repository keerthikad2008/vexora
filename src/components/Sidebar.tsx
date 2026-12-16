import React from 'react';
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  FileText,
  History,
  LayoutDashboard,
  Radar,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useVexora } from '../context/VexoraContext';
import { NavPage } from '../types/vexora';
import { VexoraLogo } from './VexoraLogo';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (v: boolean) => void;
}

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'scanner', label: 'New Scan', icon: Radar },
  { id: 'history', label: 'Scan History', icon: History },
  { id: 'vulnerabilities', label: 'Vulnerabilities', icon: ShieldAlert },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}) => {
  const { activePage, setActivePage, findings, setFocusedScanId, settings } = useVexora();
  const openCount = findings.filter((f) => f.status !== 'Resolved').length;
  const criticalOpenCount = findings.filter(
    (f) => f.severity === 'Critical' && f.status !== 'Resolved'
  ).length;

  const handleNav = (id: NavPage) => {
    if (id !== 'vulnerabilities') {
      setFocusedScanId(null);
    }
    setActivePage(id);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen flex flex-col border-r border-sky-300/12 bg-[#050b1a]/88 backdrop-blur-2xl transition-all duration-300 ease-out lg:sticky ${
          collapsed ? 'w-[82px]' : 'w-[264px]'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 h-20 border-b border-sky-300/10">
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="text-left focus:outline-none"
          >
            <VexoraLogo
              size={38}
              showWordmark={!collapsed}
              showTagline={!collapsed}
            />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1.5" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                title={collapsed ? item.label : undefined}
                className={`group relative w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'text-white bg-gradient-to-r from-cyan-400/18 via-sky-400/12 to-violet-500/15 border border-cyan-300/35 shadow-[0_0_20px_-6px_rgba(0,240,255,0.4)]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                } ${collapsed ? 'justify-center px-2' : ''}`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-cyan-300 to-violet-400 shadow-[0_0_10px_#00f0ff]" />
                )}

                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    isActive
                      ? 'text-cyan-300 drop-shadow-[0_0_8px_rgba(0,240,255,0.65)]'
                      : 'text-slate-400 group-hover:text-cyan-300'
                  }`}
                />

                {!collapsed && (
                  <span className="flex-1 text-left truncate">{item.label}</span>
                )}

                {!collapsed && item.id === 'vulnerabilities' && openCount > 0 && (
                  <span
                    className={`text-[11px] font-mono-code px-1.5 py-0.5 rounded-md border ${
                      criticalOpenCount > 0
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                        : 'bg-cyan-500/15 text-cyan-200 border-cyan-400/30'
                    }`}
                  >
                    {openCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Telemetry & Collapse Card */}
        <div className="p-3 border-t border-sky-300/10 space-y-2.5">
          {!collapsed && (
            <div className="rounded-xl bg-slate-900/65 border border-cyan-400/15 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 text-cyan-300 font-medium">
                  <Activity className="h-3.5 w-3.5 animate-pulse" />
                  Safe Engine Ready
                </span>
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 truncate">
                {settings.profile.fullName} • {settings.profile.clearanceLevel}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex w-full items-center justify-center gap-2 rounded-xl border border-sky-300/12 bg-white/[0.02] py-2 text-xs text-slate-400 hover:text-white hover:border-cyan-400/30 transition-colors"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};
