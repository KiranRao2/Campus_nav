import { useState } from 'react';
import { Building2, BookOpen, FlaskConical, Coffee, Dumbbell, Bus, ShieldCheck } from 'lucide-react';

const CATEGORY_ICONS = {
  Academic: FlaskConical,
  'Library & Study': BookOpen,
  'Dining & Commons': Coffee,
  Recreation: Dumbbell,
  Transit: Bus,
  Services: ShieldCheck,
};

export default function BuildingVisual({ building, className = 'h-44' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const Icon = CATEGORY_ICONS[building.category] || Building2;
  const showImage = Boolean(building.image) && !imgFailed;

  return (
    <div className={`relative w-full overflow-hidden bg-slate-900 ${className}`}>
      {showImage ? (
        <img
          src={building.image}
          alt={`${building.name} architectural view`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="relative flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 via-slate-800 to-blue-950">
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full opacity-15"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern id={`grid-${building.id}`} width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#94A3B8" strokeWidth="0.75" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#grid-${building.id})`} />
          </svg>
          <div className="relative z-10 flex flex-col items-center gap-2 text-slate-300">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-600/60 bg-slate-900/60">
              <Icon className="h-5 w-5 text-blue-300" />
            </div>
            <span className="font-mono text-xs tracking-wider text-slate-300">{building.code} · {building.zone}</span>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white">
        <span className="font-mono text-xs font-medium tracking-wide text-slate-100">
          {building.code}
        </span>
        <span className="text-xs text-slate-200">{building.zone}</span>
      </div>
    </div>
  );
}
