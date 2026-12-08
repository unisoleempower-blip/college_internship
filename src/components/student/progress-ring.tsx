'use client';

interface ProgressRingProps {
  label: string;
  verified: number;
  mentorVerified: number;
  logged: number;
  target: number;
  accentColor: string;
}

export function ProgressRing({
  label,
  verified,
  mentorVerified,
  logged,
  target,
  accentColor,
}: ProgressRingProps) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const pct = target > 0 ? Math.min(100, Math.round((verified / target) * 100)) : 0;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="relative h-24 w-24 shrink-0">
        <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="8"
          />
          <circle
            cx="48"
            cy="48"
            r={radius}
            fill="none"
            stroke={accentColor}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-bold text-slate-900">{pct}%</span>
        </div>
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm font-semibold text-slate-900">{label}</p>
        <p className="text-xs text-slate-600">
          <span className="font-semibold text-slate-900">{verified}h</span> / {target}h target
        </p>
        <div className="space-y-0.5 pt-1 text-[11px] text-slate-500">
          <p>Logged: {logged}h</p>
          <p>Mentor verified: {mentorVerified}h</p>
          <p>Coordinator verified: {verified}h</p>
        </div>
      </div>
    </div>
  );
}

