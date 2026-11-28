import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Scissors,
  Activity,
  ShieldCheck,
  Calendar,
  Sparkles,
  Zap,
  Clock,
  Smartphone,
  Plus,
  Building2,
  Store,
  Loader2
} from 'lucide-react';
import Navbar from '../components/common/Navbar.jsx';
import { LogoMark } from '../components/common/Logo.jsx';
import { usePlatformBusinesses } from '../hooks/usePlatformBusinesses.js';

// Mapeo de slugs seed → ícono (fallback: Store)
const SLUG_ICON_MAP = {
  'barberia-el-bigote': Scissors,
  'kinesio-bienestar': Activity
};

function BusinessCard({ business }) {
  const navigate = useNavigate();
  const Icon = SLUG_ICON_MAP[business.slug] || Store;

  return (
    <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-5 relative overflow-hidden group shadow-lg">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="w-12 h-12 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Icon className="w-6 h-6" />
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-800 text-amber-300 border border-slate-700">
            {business.services?.[0]?.name || 'Comercio'}
          </span>
        </div>

        <div>
          <h3 className="text-xl font-bold text-white group-hover:text-blue-400 transition-colors">
            {business.name}
          </h3>
          <p className="text-xs text-slate-400 mt-1 line-clamp-2">
            {business.services?.map(s => s.name).join(' • ') || 'Sin servicios registrados'}
          </p>
        </div>

        <div className="pt-2 flex items-center gap-2 text-xs text-slate-500 font-mono">
          <span>Slug: /b/{business.slug}</span>
          <span>•</span>
          <span>PIN: {business.adminPin}</span>
        </div>
      </div>

      {/* Acciones */}
      <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
        <button
          type="button"
          onClick={() => navigate(`/b/${business.slug}`)}
          className="py-2.5 px-3 rounded-xl font-bold text-xs bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/15 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Sacar Turno</span>
        </button>

        <button
          type="button"
          onClick={() => navigate(`/admin/${business.slug}`)}
          className="py-2.5 px-3 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
          <span>Panel Admin</span>
        </button>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [customSlug, setCustomSlug] = useState('');
  const navigate = useNavigate();
  const { businesses, loading: loadingBusinesses } = usePlatformBusinesses();

  const handleCustomGo = (target) => {
    const slug = customSlug.trim().toLowerCase();
    if (!slug) return;
    if (target === 'admin') {
      navigate(`/admin/${slug}`);
    } else {
      navigate(`/b/${slug}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl mx-auto px-4 py-8 sm:py-12 w-full space-y-12">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>SaaS Multi-Tenant de Turnos &amp; Fila Virtual</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            Gestión inteligente de turnos con{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-amber-300">
              fila virtual en tiempo real
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-400 max-w-2xl mx-auto">
            Reservas atómicas sin solapamientos, auto check-in móvil al llegar y panel ágil para recepcionistas sincronizado mediante WebSockets.
          </p>
        </div>

        {/* Comercios Registrados */}
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-400" />
              <span>Comercios registrados</span>
              {!loadingBusinesses && (
                <span className="text-xs text-slate-500 font-normal">({businesses.length})</span>
              )}
            </h2>

            {/* Botón "Nuevo comercio" */}
            <Link
              to="/onboarding"
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-500/20 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nuevo comercio
            </Link>
          </div>

          {loadingBusinesses ? (
            <div className="flex items-center justify-center py-12 gap-3 text-slate-500">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-sm">Cargando comercios…</span>
            </div>
          ) : businesses.length === 0 ? (
            <div className="text-center py-12 rounded-2xl border border-dashed border-slate-800 space-y-3">
              <Building2 className="w-10 h-10 text-slate-700 mx-auto" />
              <p className="text-sm text-slate-500">No hay comercios registrados todavía.</p>
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Registrar el primer comercio
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {businesses.map((b) => (
                <BusinessCard key={b.slug} business={b} />
              ))}
            </div>
          )}
        </div>

        {/* Buscador / Selector por Slug Personalizado */}
        <div className="p-6 sm:p-8 rounded-2xl bg-slate-900/90 border border-slate-800 max-w-2xl mx-auto space-y-4 shadow-xl">
          <div className="text-center space-y-1">
            <h3 className="text-base font-bold text-white">
              ¿Quieres acceder a otro comercio por su identificador?
            </h3>
            <p className="text-xs text-slate-400">
              Ingresa el slug único del tenant para acceder a su página de reservas o panel de recepción.
            </p>
          </div>

          <div className="space-y-3">
            <div className="relative">
              <input
                type="text"
                placeholder="ej. barberia-el-bigote"
                value={customSlug}
                onChange={(e) => setCustomSlug(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCustomGo('booking');
                }}
                className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-sm font-medium text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={!customSlug.trim()}
                onClick={() => handleCustomGo('booking')}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Ir a Reserva Pública</span>
              </button>

              <button
                type="button"
                disabled={!customSlug.trim()}
                onClick={() => handleCustomGo('admin')}
                className="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                <span>Ir a Panel Admin</span>
              </button>
            </div>
          </div>
        </div>

        {/* Ventajas del SaaS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">Reserva Atómica</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Bloqueo transaccional contra condiciones de carrera. Sin sobreturnos.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">Check-in Móvil</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">
                El cliente confirma su llegada con un toque e ingresa a la fila virtual.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">En Vivo por WebSockets</h4>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Posición y turnos llamados se actualizan instantáneamente sin recargar.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        <p className="inline-flex items-center justify-center gap-2">
          <LogoMark className="w-4 h-4" />
          <span>TurnoFlow © {new Date().getFullYear()} — SaaS Multi-Tenant de Turnos &amp; Fila Virtual</span>
        </p>
      </footer>
    </div>
  );
}
