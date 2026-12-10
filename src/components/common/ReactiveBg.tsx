/**
 * src/components/common/ReactiveBg.tsx
 * ────────────────────────────────────
 * Rich ReactBits-inspired interactive constellation + geometric lattice canvas
 * background for Landing, Login, and Signup views (zero gradients, theme-aware).
 */

import { useEffect, useRef } from 'react';
import { useSettingsStore } from '../../stores/settingsStore';
import { getVizPalette } from '../../lib/vizTheme';

interface Dot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  pulseOffset: number;
}

export default function ReactiveBg({ subtle = false }: { subtle?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: -999, y: -999 });
  const theme = useSettingsStore((s) => s.theme);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      pointerRef.current = { x: e.clientX, y: e.clientY };
    };
    const onLeave = () => {
      pointerRef.current = { x: -999, y: -999 };
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let dots: Dot[] = [];

    const setup = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(115, Math.max(52, Math.floor((w * h) / 13000)));
      dots = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.65,
        vy: (Math.random() - 0.5) * 0.65,
        r: idx % 5 === 0 ? 3.2 : 2.1,
        pulseOffset: Math.random() * Math.PI * 2,
      }));
    };

    setup();
    window.addEventListener('resize', setup);

    const draw = (time: number) => {
      const palette = getVizPalette(theme);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural grid dots
      const spacing = 48;
      ctx.fillStyle = palette.grid;
      for (let gx = spacing / 2; gx < w; gx += spacing) {
        for (let gy = spacing / 2; gy < h; gy += spacing) {
          const md = Math.hypot(gx - px, gy - py);
          ctx.fillRect(gx - 1, gy - 1, md < 150 ? 2.5 : 1.5, md < 150 ? 2.5 : 1.5);
        }
      }

      // Interactive pointer aura ring
      if (px > 0 && py > 0) {
        ctx.beginPath();
        ctx.arc(px, py, 165, 0, Math.PI * 2);
        ctx.strokeStyle = palette.accent;
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0 || d.x > w) d.vx *= -1;
        if (d.y < 0 || d.y > h) d.vy *= -1;

        const md = Math.hypot(d.x - px, d.y - py);
        if (md < 185 && md > 0.1) {
          const strength = 1 - md / 185;
          d.x += ((d.x - px) / md) * strength * 0.85;
          d.y += ((d.y - py) / md) * strength * 0.85;

          ctx.beginPath();
          ctx.strokeStyle = palette.accent;
          ctx.globalAlpha = strength * 0.65;
          ctx.lineWidth = 1.5;
          ctx.moveTo(px, py);
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
        }

        for (let j = i + 1; j < dots.length; j++) {
          const o = dots[j];
          const dist = Math.hypot(d.x - o.x, d.y - o.y);
          if (dist < 145) {
            ctx.beginPath();
            ctx.strokeStyle = palette.edge;
            ctx.globalAlpha = (1 - dist / 145) * 0.38;
            ctx.lineWidth = 1.1;
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(o.x, o.y);
            ctx.stroke();
          }
        }

        const pulse = Math.sin(time * 0.002 + d.pulseOffset) * 0.5 + 0.5;
        ctx.beginPath();
        ctx.arc(d.x, d.y, md < 155 ? d.r + 1.4 : d.r + pulse * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = md < 155 ? palette.accent : palette.stroke;
        ctx.globalAlpha = md < 155 ? 0.95 : 0.7;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', setup);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        opacity: subtle ? 0.32 : 1,
        pointerEvents: 'none',
      }}
    />
  );
}
