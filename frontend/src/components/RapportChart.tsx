import type { RapportPoint } from '../types';

interface RapportChartProps {
  points: RapportPoint[];
  compact?: boolean;
}

const DOT_COLORS: Record<string, string> = {
  respectful: '#4A6F5F',
  neutral: '#416180',
  rushed: '#B7791F',
  forceful: '#9E4A47',
};

export function RapportChart({ points, compact = false }: RapportChartProps) {
  if (!points || points.length < 2) {
    if (compact) {
      return (
        <p className="text-[11px] italic text-[#7A8599]">
          Send a message to track Comfort &amp; Trust live across turns.
        </p>
      );
    }
    return null;
  }

  const width = compact ? 280 : 640;
  const height = compact ? 92 : 190;
  const padL = compact ? 22 : 34;
  const padR = compact ? 10 : 18;
  const padT = compact ? 10 : 18;
  const padB = compact ? 18 : 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxIdx = Math.max(points.length - 1, 1);
  const xFor = (i: number) => padL + (i / maxIdx) * innerW;
  const yFor = (val: number) => padT + ((100 - Math.max(0, Math.min(100, val))) / 100) * innerH;

  const comfortPath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(pt.comfort_level).toFixed(1)}`)
    .join(' ');
  const trustPath = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i).toFixed(1)} ${yFor(pt.trust_level).toFixed(1)}`)
    .join(' ');

  const comfortArea = `${comfortPath} L ${xFor(points.length - 1).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${padL.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;

  const gridLines = compact ? [0, 50, 100] : [0, 25, 50, 75, 100];

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        role="img"
        aria-label="Comfort and trust trajectory across conversation turns"
      >
        <defs>
          <linearGradient id={compact ? 'comfortFillSm' : 'comfortFillLg'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4A6F5F" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#4A6F5F" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridLines.map((val) => {
          const y = yFor(val);
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="#E7E1D6"
                strokeWidth={val === 50 ? '1' : '0.75'}
                strokeDasharray={val === 50 ? '3 3' : undefined}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fontSize={compact ? 8 : 10}
                fill="#7A8599"
              >
                {val}
              </text>
            </g>
          );
        })}

        <path d={comfortArea} fill={`url(#${compact ? 'comfortFillSm' : 'comfortFillLg'})`} />

        <path
          d={comfortPath}
          fill="none"
          stroke="#4A6F5F"
          strokeWidth={compact ? 2 : 2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={trustPath}
          fill="none"
          stroke="#416180"
          strokeWidth={compact ? 1.8 : 2.3}
          strokeDasharray="4 3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((pt, i) => {
          const x = xFor(i);
          const color = pt.behaviour_tag ? DOT_COLORS[pt.behaviour_tag] ?? '#4A6F5F' : '#8A94A6';
          return (
            <g key={`${pt.turn_index}-${i}`}>
              <circle
                cx={x}
                cy={yFor(pt.comfort_level)}
                r={compact ? 2.6 : 4}
                fill={color}
                stroke="#FFFFFF"
                strokeWidth="1.2"
              >
                <title>
                  {pt.turn_index === 0
                    ? `Start — Comfort ${pt.comfort_level}%, Trust ${pt.trust_level}%`
                    : `Turn ${pt.turn_index} (${pt.behaviour_tag ?? 'turn'}) — Comfort ${pt.comfort_level}%, Trust ${pt.trust_level}%`}
                </title>
              </circle>
              {(!compact || i === 0 || i === points.length - 1) && (
                <text
                  x={x}
                  y={height - (compact ? 4 : 6)}
                  textAnchor="middle"
                  fontSize={compact ? 8 : 10}
                  fill="#6A768C"
                >
                  {pt.turn_index === 0 ? 'Start' : `T${pt.turn_index}`}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div className={`mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 ${compact ? 'text-[10px]' : 'text-xs'} text-[#5B687D]`}>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 rounded-full bg-[#4A6F5F]" />
          Comfort
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 border-t-2 border-dashed border-[#416180]" />
          Trust
        </span>
        {!compact && (
          <span className="ml-auto inline-flex flex-wrap items-center gap-3 text-[11px]">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#4A6F5F]" /> Respectful</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#416180]" /> Neutral</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#B7791F]" /> Rushed</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#9E4A47]" /> Forceful</span>
          </span>
        )}
      </div>
    </div>
  );
}
