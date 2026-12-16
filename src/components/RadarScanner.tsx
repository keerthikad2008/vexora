import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface RadarScannerProps {
  scanning: boolean;
  progress: number;
  findingsDetected: number;
}

export const RadarScanner: React.FC<RadarScannerProps> = ({
  scanning,
  progress,
  findingsDetected,
}) => {
  const uid = React.useId().replace(/:/g, '');

  return (
    <div className="relative flex items-center justify-center w-60 h-60 mx-auto select-none">
      {/* Outer Ambient Pulse */}
      <div
        className={`absolute inset-2 rounded-full transition-opacity duration-500 ${
          scanning ? 'opacity-100 animate-pulse' : 'opacity-35'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(0,240,255,0.18) 0%, rgba(139,92,246,0.12) 55%, transparent 75%)',
        }}
      />

      <svg viewBox="0 0 240 240" className="w-full h-full relative z-10">
        <defs>
          <linearGradient id={`radar-sweep-${uid}`} x1="0.5" y1="0.5" x2="1" y2="0.15">
            <stop offset="0%" stopColor="#00F0FF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Concentric Rings */}
        <circle cx="120" cy="120" r="106" fill="rgba(5, 11, 26, 0.72)" stroke="rgba(125,211,252,0.22)" strokeWidth="1" />
        <circle cx="120" cy="120" r="78" fill="none" stroke="rgba(125,211,252,0.16)" strokeWidth="1" strokeDasharray="4 4" />
        <circle cx="120" cy="120" r="48" fill="none" stroke="rgba(125,211,252,0.18)" strokeWidth="1" />
        <circle cx="120" cy="120" r="20" fill="rgba(0,240,255,0.08)" stroke="rgba(0,240,255,0.35)" strokeWidth="1.2" />

        {/* Crosshairs */}
        <line x1="14" y1="120" x2="226" y2="120" stroke="rgba(125,211,252,0.12)" strokeWidth="1" />
        <line x1="120" y1="14" x2="120" y2="226" stroke="rgba(125,211,252,0.12)" strokeWidth="1" />

        {/* Rotating Radar Sweep Wedge */}
        {scanning && (
          <g className="vx-radar-sweep" style={{ transformOrigin: '120px 120px' }}>
            <path
              d="M120 120 L120 14 A106 106 0 0 1 212 68 Z"
              fill={`url(#radar-sweep-${uid})`}
            />
            <line
              x1="120"
              y1="120"
              x2="120"
              y2="14"
              stroke="#00F0FF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Dynamic Radar Blips */}
        {(scanning || progress > 0) && (
          <>
            {progress > 18 && (
              <circle cx="164" cy="72" r="4" fill="#38BDF8" className="animate-ping" style={{ animationDuration: '2.2s' }} />
            )}
            {progress > 18 && <circle cx="164" cy="72" r="3" fill="#00F0FF" />}

            {progress > 45 && (
              <circle
                cx="78"
                cy="154"
                r="3.5"
                fill={findingsDetected > 0 ? '#FB7185' : '#34D399'}
              />
            )}

            {progress > 72 && (
              <circle
                cx="176"
                cy="158"
                r="3.5"
                fill={findingsDetected > 1 ? '#FBBF24' : '#38BDF8'}
              />
            )}
          </>
        )}
      </svg>

      {/* Center Core Readout */}
      <div className="absolute z-20 flex flex-col items-center justify-center pointer-events-none">
        {scanning ? (
          <span className="font-mono-code text-sm font-bold text-cyan-200 drop-shadow-[0_0_8px_rgba(0,240,255,0.8)]">
            {progress}%
          </span>
        ) : (
          <ShieldCheck className="h-5 w-5 text-cyan-300" />
        )}
      </div>
    </div>
  );
};
