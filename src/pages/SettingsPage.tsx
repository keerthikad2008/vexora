import React, { useState } from 'react';
import {
  Bell,
  Info,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import { VexoraLogo } from '../components/VexoraLogo';
import { useVexora } from '../context/VexoraContext';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetDemoData, pushToast } = useVexora();
  const [profileForm, setProfileForm] = useState(settings.profile);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings((prev) => ({
      ...prev,
      profile: profileForm,
    }));
    pushToast({
      title: 'Profile Updated',
      description: 'Analyst profile saved for upcoming reports and sessions.',
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6 vx-page-enter">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Platform Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure analyst profile, visual telemetry aesthetics, notifications, and workspace controls.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* User Profile */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-6 vx-glass rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <User className="h-4 w-4 text-cyan-300" />
              User Profile
            </h2>
            <span className="font-mono-code text-[11px] text-cyan-300 bg-cyan-400/10 border border-cyan-400/25 px-2 py-0.5 rounded">
              {profileForm.clearanceLevel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Full Name</label>
              <input
                type="text"
                value={profileForm.fullName}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                }
                className="vx-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Security Role</label>
              <input
                type="text"
                value={profileForm.role}
                onChange={(e) => setProfileForm((p) => ({ ...p, role: e.target.value }))}
                className="vx-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Organization</label>
              <input
                type="text"
                value={profileForm.organization}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, organization: e.target.value }))
                }
                className="vx-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Contact Email</label>
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                className="vx-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="vx-glow-btn rounded-xl px-5 py-2.5 text-xs inline-flex items-center gap-2"
            >
              <Save className="h-3.5 w-3.5" />
              Save Profile
            </button>
          </div>
        </form>

        {/* Theme Preferences */}
        <div className="lg:col-span-6 vx-glass rounded-2xl p-6 space-y-5">
          <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <Palette className="h-4 w-4 text-violet-300" />
            Theme & Glassmorphism Preferences
          </h2>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-2">Background Tone</label>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { id: 'midnight-navy', label: 'Midnight Navy', desc: 'Deep cyber navy' },
                  { id: 'deep-obsidian', label: 'Deep Obsidian', desc: 'Ultra-dark charcoal' },
                ].map((opt) => {
                  const active = settings.theme.surfaceStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        updateSettings((prev) => ({
                          ...prev,
                          theme: {
                            ...prev.theme,
                            surfaceStyle: opt.id as 'midnight-navy' | 'deep-obsidian',
                          },
                        }))
                      }
                      className={`text-left rounded-xl p-3 border transition-all ${
                        active
                          ? 'bg-cyan-400/15 border-cyan-300/55 text-white'
                          : 'bg-slate-900/55 border-sky-300/12 text-slate-400 hover:text-white'
                      }`}
                    >
                      <p className="font-semibold">{opt.label}</p>
                      <p className="text-[11px] opacity-75 mt-0.5">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-2">Neon Glow Intensity</label>
              <div className="grid grid-cols-3 gap-2">
                {(['subtle', 'balanced', 'electric'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() =>
                      updateSettings((prev) => ({
                        ...prev,
                        theme: { ...prev.theme, glowIntensity: lvl },
                      }))
                    }
                    className={`rounded-xl py-2 px-3 capitalize font-medium border transition-all ${
                      settings.theme.glowIntensity === lvl
                        ? 'bg-violet-500/20 border-violet-400/55 text-white'
                        : 'bg-slate-900/55 border-sky-300/12 text-slate-400 hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-900/55 border border-sky-300/12 p-3.5">
              <div>
                <p className="font-medium text-white">Animated Cyber Grid & Particles</p>
                <p className="text-[11px] text-slate-400">
                  Toggle ambient canvas particles and background grid motion
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.theme.animatedBackground}
                onChange={(e) =>
                  updateSettings((prev) => ({
                    ...prev,
                    theme: { ...prev.theme, animatedBackground: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-cyan-400"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-900/55 border border-sky-300/12 p-3.5">
              <div>
                <p className="font-medium text-white">Compact Findings Density</p>
                <p className="text-[11px] text-slate-400">
                  Tighter card spacing when reviewing large finding sets
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.theme.compactTables}
                onChange={(e) =>
                  updateSettings((prev) => ({
                    ...prev,
                    theme: { ...prev.theme, compactTables: e.target.checked },
                  }))
                }
                className="h-4 w-4 accent-cyan-400"
              />
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <div className="lg:col-span-6 vx-glass rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
            <Bell className="h-4 w-4 text-cyan-300" />
            Notification Settings
          </h2>

          <div className="space-y-3 text-xs">
            {[
              {
                key: 'scanCompletionToast' as const,
                title: 'Scan Completion Notifications',
                desc: 'Display toast confirmation when a vulnerability assessment finishes',
              },
              {
                key: 'criticalAlertToast' as const,
                title: 'Critical Finding Alerts',
                desc: 'Highlight high-priority toast alerts when Critical severities are logged',
              },
              {
                key: 'weeklyPostureSummary' as const,
                title: 'Weekly Posture Digest',
                desc: 'Track weekly risk posture improvements in report summaries',
              },
              {
                key: 'radarPulseCue' as const,
                title: 'Live Radar Telemetry Cues',
                desc: 'Animate radar blip indicators during active inspections',
              },
            ].map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between gap-4 rounded-xl bg-slate-900/55 border border-sky-300/12 p-3.5 cursor-pointer"
              >
                <div>
                  <p className="font-medium text-white">{item.title}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={settings.notifications[item.key]}
                  onChange={(e) =>
                    updateSettings((prev) => ({
                      ...prev,
                      notifications: {
                        ...prev.notifications,
                        [item.key]: e.target.checked,
                      },
                    }))
                  }
                  className="h-4 w-4 accent-cyan-400 shrink-0"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Application Information & About VEXORA */}
        <div className="lg:col-span-6 vx-glass rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <Info className="h-4 w-4 text-cyan-300" />
              Application Information & About VEXORA
            </h2>
            <button
              type="button"
              onClick={resetDemoData}
              className="rounded-lg border border-sky-300/20 bg-white/[0.04] hover:border-cyan-400/45 px-3 py-1.5 text-xs text-slate-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5 text-cyan-300" />
              Restore Demo Data
            </button>
          </div>

          <div className="rounded-xl bg-slate-900/65 border border-cyan-400/20 p-4 space-y-3">
            <VexoraLogo size={42} showWordmark showTagline />
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong className="text-white">VEXORA</strong> is an Intelligent Vulnerability
              Assessment & Security Monitoring Platform built to empower engineering and security
              teams with clear visibility into HTTP headers, TLS posture, outdated component
              banners, web misconfigurations, and local lab service hygiene.
            </p>
            <div className="flex items-start gap-2 text-[11px] text-cyan-200 bg-cyan-400/10 border border-cyan-400/20 rounded-lg p-3">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-cyan-300" />
              <span>
                Ethical Assessment Guarantee: VEXORA performs strictly non-invasive posture
                inspections restricted to localhost, RFC1918 lab subnets, and authorized
                environments.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-900/55 border border-sky-300/10 p-3">
              <span className="text-slate-400 block text-[11px]">Platform Release</span>
              <span className="font-mono-code text-white font-semibold">VEXORA v2.4.0</span>
            </div>
            <div className="rounded-xl bg-slate-900/55 border border-sky-300/10 p-3">
              <span className="text-slate-400 block text-[11px]">Assessment Engine</span>
              <span className="font-mono-code text-cyan-300 font-semibold">
                Safe Posture + Demo
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
