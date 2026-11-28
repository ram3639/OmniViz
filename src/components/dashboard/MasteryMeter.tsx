/**
 * src/components/dashboard/MasteryMeter.tsx
 * ─────────────────────────────────────────
 * Circular SVG progress ring showing 70% Core Mastery percentage.
 * Dotted ring stroke = explored modules, solid ring stroke = mastered modules.
 * Animates smoothly on progress updates via CSS transitions.
 *
 * Props:
 *   - percentage: 0-100 mastered percentage
 *   - exploredPercentage: 0-100 explored percentage (shown as dotted ring)
 *   - size: ring diameter in pixels (default 80)
 *   - label: text label below the ring
 */

interface MasteryMeterProps {
  percentage: number;
  exploredPercentage?: number;
  size?: number;
  label?: string;
  moduleStats?: { mastered: number; total: number };
}

export default function MasteryMeter({
  percentage,
  exploredPercentage = 0,
  size = 80,
  label,
  moduleStats,
}: MasteryMeterProps) {
  const strokeWidth = size > 60 ? 5 : 3;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  // Mastered arc (solid green)
  const masteredDash = (percentage / 100) * circumference;
  // Explored arc (dotted yellow) — only the part beyond mastered
  const exploredOnly = Math.max(0, exploredPercentage - percentage);

  return (
    <div className="mastery-meter" style={{ width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background ring */}
        <circle
          cx={center} cy={center} r={radius}
          fill="none"
          stroke="var(--border-primary)"
          strokeWidth={strokeWidth}
        />

        {/* Explored ring (dotted yellow, behind mastered) */}
        {exploredOnly > 0 && (
          <circle
            cx={center} cy={center} r={radius}
            fill="none"
            stroke="var(--accent-warning)"
            strokeWidth={strokeWidth}
            strokeDasharray={`3 3`}
            strokeDashoffset={-masteredDash}
            strokeLinecap="round"
            transform={`rotate(-90 ${center} ${center})`}
            style={{ opacity: 0.6, transition: 'stroke-dashoffset 0.5s ease' }}
          />
        )}

        {/* Mastered ring (solid green) */}
        {percentage > 0 && (
          <circle
            cx={center} cy={center} r={radius}
            fill="none"
            stroke="var(--accent-success)"
            strokeWidth={strokeWidth + 1}
            strokeDasharray={`${masteredDash} ${circumference - masteredDash}`}
            strokeLinecap="round"
            transform={`rotate(-90 ${center} ${center})`}
            style={{ transition: 'stroke-dasharray 0.8s ease' }}
          />
        )}

        {/* Center text */}
        <text
          x={center} y={center}
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--text-primary)"
          fontSize={size > 60 ? '1rem' : '0.75rem'}
          fontWeight="700"
          fontFamily="var(--font-sans)"
        >
          {percentage}%
        </text>
      </svg>

      {/* Labels below the ring */}
      {(label || moduleStats) && (
        <div className="meter-label">
          {label && <p className="meter-label-text">{label}</p>}
          {moduleStats && (
            <p className="meter-stats">
              {moduleStats.mastered} / {moduleStats.total} mastered
            </p>
          )}
        </div>
      )}

      <style>{`
        .mastery-meter {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }
        .meter-label { text-align: center; }
        .meter-label-text {
          font-size: 0.75rem;
          color: var(--text-secondary);
          font-weight: 500;
        }
        .meter-stats {
          font-size: 0.7rem;
          color: var(--text-tertiary);
          margin-top: 2px;
        }
      `}</style>
    </div>
  );
}
