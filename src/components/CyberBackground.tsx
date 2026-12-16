import React, { useEffect, useRef } from 'react';
import { useVexora } from '../context/VexoraContext';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  cyan: boolean;
}

export const CyberBackground: React.FC = () => {
  const { settings } = useVexora();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animated = settings.theme.animatedBackground;

  useEffect(() => {
    if (!animated) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = Math.min(34, Math.max(16, Math.floor(window.innerWidth / 48)));
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.24,
      vy: (Math.random() - 0.5) * 0.24,
      r: 1 + Math.random() * 1.6,
      alpha: 0.16 + Math.random() * 0.35,
      cyan: Math.random() > 0.32,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.cyan
          ? `rgba(0, 240, 255, ${p.alpha})`
          : `rgba(139, 92, 246, ${p.alpha})`;
        ctx.fill();
      }

      // Subtle connecting lines between nearby particles
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - dist / 130) * 0.08})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [animated]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Ambient Radial Mesh Gradients */}
      <div
        className="absolute -top-40 -left-32 h-[540px] w-[540px] rounded-full opacity-35 blur-[130px]"
        style={{ background: 'radial-gradient(circle, rgba(0,240,255,0.22), transparent 70%)' }}
      />
      <div
        className="absolute top-1/3 -right-40 h-[560px] w-[560px] rounded-full opacity-30 blur-[140px]"
        style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.24), transparent 70%)' }}
      />
      <div
        className="absolute -bottom-48 left-1/3 h-[460px] w-[460px] rounded-full opacity-25 blur-[130px]"
        style={{ background: 'radial-gradient(circle, rgba(56,189,248,0.2), transparent 70%)' }}
      />

      {/* Animated Cyber Grid */}
      <div className={`absolute inset-0 ${animated ? 'vx-cyber-grid' : 'opacity-40 vx-cyber-grid'}`} style={!animated ? { animation: 'none' } : undefined} />

      {/* Subtle Floating Particle Canvas */}
      {animated && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />}
    </div>
  );
};
