import { Link } from 'react-router-dom';
import { ShieldCheck, Calendar, Zap } from 'lucide-react';
import ConnectionBadge from './ConnectionBadge.jsx';

export default function Navbar({ businessSlug, businessName, showAdminLink = true }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo y Nombre */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black shadow-lg shadow-blue-500/20 group-hover:bg-blue-500 transition-colors">
            <Zap className="w-5 h-5 text-amber-300 fill-amber-300" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
              Turno<span className="text-blue-400">Flow</span>
            </span>
            {businessName && (
              <p className="text-xs text-slate-400 truncate max-w-[160px] sm:max-w-xs font-medium">
                {businessName}
              </p>
            )}
          </div>
        </Link>

        {/* Acciones y Estado en Vivo */}
        <div className="flex items-center gap-3">
          <ConnectionBadge />

          {businessSlug && showAdminLink && (
            <Link
              to={`/admin/${businessSlug}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-all"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Panel Recepción</span>
            </Link>
          )}

          {businessSlug && !showAdminLink && (
            <Link
              to={`/b/${businessSlug}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-all"
            >
              <Calendar className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Reservar Turno</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
