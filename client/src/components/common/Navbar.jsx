import { Link } from 'react-router-dom';
import { ShieldCheck, Calendar } from 'lucide-react';
import ConnectionBadge from './ConnectionBadge.jsx';
import Logo from './Logo.jsx';

export default function Navbar({ businessSlug, businessName, showAdminLink = true }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        {/* Logo y Nombre */}
        <Link to="/" className="group">
          <Logo subtitle={businessName} />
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
