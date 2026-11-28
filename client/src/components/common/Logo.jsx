import { useId } from 'react';

/**
 * Isotipo SVG de TurnoFlow:
 * Combina una "T" fluida en movimiento (turnos + flujo) con un indicador ámbar de tiempo real.
 */
export function LogoMark({ className = 'w-9 h-9' }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `tf-bg-${uid}`;
  const amberId = `tf-amber-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id={amberId} x1="42" y1="14" x2="54" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="#ffffff"
        strokeOpacity="0.16"
        strokeWidth="1.5"
      />

      {/* Barra superior */}
      <path
        d="M17 21.5C17 19.567 18.567 18 20.5 18H40.5C42.433 18 44 19.567 44 21.5C44 23.433 42.433 25 40.5 25H20.5C18.567 25 17 23.433 17 21.5Z"
        fill="#ffffff"
      />

      {/* Tallo fluido */}
      <path
        d="M27.5 25H34.5V35.5C34.5 38.2614 36.7386 40.5 39.5 40.5H45.5C47.433 40.5 49 42.067 49 44C49 45.933 47.433 47.5 45.5 47.5H38.5C32.4249 47.5 27.5 42.5751 27.5 36.5V25Z"
        fill="#ffffff"
      />

      {/* Trazo secundario de fila */}
      <path
        d="M17 34.5C17 32.567 18.567 31 20.5 31H22.5C24.433 31 26 32.567 26 34.5C26 36.433 24.433 38 22.5 38H20.5C18.567 38 17 36.433 17 34.5Z"
        fill="#bfdbfe"
      />

      {/* Indicador ámbar en vivo */}
      <circle cx="46.5" cy="21.5" r="4.5" fill={`url(#${amberId})`} />
    </svg>
  );
}

/**
 * Logo completo de TurnoFlow (isotipo + wordmark).
 */
export default function Logo({
  sizeClassName = 'w-9 h-9',
  textClassName = 'text-lg',
  subtitle = null
}) {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark
        className={`${sizeClassName} shrink-0 shadow-lg shadow-blue-500/20 rounded-xl transition-transform group-hover:scale-105`}
      />
      <div>
        <span className={`${textClassName} font-bold tracking-tight text-white flex items-center`}>
          Turno<span className="text-blue-400">Flow</span>
        </span>
        {subtitle && (
          <p className="text-xs text-slate-400 truncate max-w-[160px] sm:max-w-xs font-medium">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
