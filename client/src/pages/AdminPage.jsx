import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useBusiness } from '../hooks/useBusiness.js';
import { useAdminQueue } from '../hooks/useAdminQueue.js';
import { exportAppointmentsExcel, getBusinessBranches } from '../services/api.js';
import Navbar from '../components/common/Navbar.jsx';
import AdminPinModal from '../components/admin/AdminPinModal.jsx';
import AdminStats from '../components/admin/AdminStats.jsx';
import AdminAppointmentList from '../components/admin/AdminAppointmentList.jsx';
import AdminConfigSettings from '../components/admin/AdminConfigSettings.jsx';
import AdminBusinessProfile from '../components/admin/AdminBusinessProfile.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import ConnectionBadge from '../components/common/ConnectionBadge.jsx';
import {
  Megaphone,
  Calendar,
  Filter,
  RefreshCw,
  LogOut,
  CheckCircle2,
  Users,
  Sliders,
  Tv,
  FileSpreadsheet,
  Download,
  Building2,
  Store,
  Plus
} from 'lucide-react';

const FILTER_OPTIONS = [
  { label: 'Todos', value: '' },
  { label: 'En Espera', value: 'WAITING' },
  { label: 'En Atención', value: 'IN_PROGRESS' },
  { label: 'Reservados', value: 'RESERVED' },
  { label: 'Completados', value: 'COMPLETED' },
  { label: 'Cancelados', value: 'CANCELLED' }
];

export default function AdminPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { business, refetch: refetchBusiness } = useBusiness(slug);
  const [activeTab, setActiveTab] = useState('queue'); // 'queue' | 'settings' | 'profile'
  const [branches, setBranches] = useState([]);

  const fetchBranches = useCallback(async () => {
    try {
      const data = await getBusinessBranches(slug);
      setBranches(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error al cargar sucursales:', err);
    }
  }, [slug]);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  const {
    pin,
    savePin,
    clearPin,
    isPinAuthenticated,
    date,
    setDate,
    statusFilter,
    setStatusFilter,
    appointments,
    loading,
    actionLoading,
    error,
    successMessage,
    refetch,
    updateStatus,
    callNext
  } = useAdminQueue(slug);

  const [exportFrom, setExportFrom] = useState('');
  const [exportTo, setExportTo] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      setExportError(null);
      const blob = await exportAppointmentsExcel(slug, {
        from: exportFrom || undefined,
        to: exportTo || undefined,
        pin
      });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `turnos-${slug}-${exportFrom || 'inicio'}-a-${exportTo || 'hoy'}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      setExportError(err.message || 'Error al exportar turnos a Excel');
    } finally {
      setIsExporting(false);
    }
  };

  // Si aún no ingresó o validó el PIN, mostrar modal de autenticación
  if (!pin || !isPinAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar businessSlug={slug} businessName={business?.name} showAdminLink={false} />
        <main className="flex-1">
          <AdminPinModal
            slug={slug}
            onSubmitPin={savePin}
            defaultPin={pin || '1234'}
            error={error}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar businessSlug={slug} businessName={business?.name} showAdminLink={false} />

      <main className="flex-1 max-w-6xl mx-auto px-4 py-6 sm:py-8 w-full space-y-6">
        {/* Cabecera del Panel */}
        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase tracking-wider">
                  Panel de Recepción
                </span>
                <ConnectionBadge />
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white mt-1">
                {business?.name || slug}
              </h1>
              {business?.brandName && business.brandName !== business.name && (
                <p className="text-xs font-semibold text-amber-400 mt-0.5">
                  Marca: {business.brandName}
                </p>
              )}
              <p className="text-xs text-slate-400 mt-0.5">
                Control de mostrador, turnos y fila virtual sincronizados en tiempo real.
              </p>

              {/* Selector de Sucursal y Enlace a Nueva Sede */}
              <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/60">
                {branches.length > 1 && (
                  <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
                    <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-xs font-semibold text-slate-400">Sucursal:</span>
                    <select
                      value={slug}
                      onChange={(e) => {
                        if (e.target.value && e.target.value !== slug) {
                          navigate(`/admin/${e.target.value}`);
                        }
                      }}
                      className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer pr-1"
                    >
                      {branches.map((b) => (
                        <option key={b.slug} value={b.slug} className="bg-slate-900 text-white">
                          {b.name} {b.address ? `(${b.address})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <Link
                  to={`/onboarding?copyFrom=${encodeURIComponent(slug)}${business?.groupKey ? `&groupKey=${encodeURIComponent(business.groupKey)}` : ''}${business?.brandName || business?.name ? `&brandName=${encodeURIComponent(business.brandName || business.name)}` : ''}`}
                  className="py-1.5 px-3 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors flex items-center gap-1.5"
                  title="Abrir o registrar una nueva sucursal para este comercio"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Agregar sucursal</span>
                </Link>
              </div>
            </div>

            {/* Acciones Rápidas */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Botón Destacado: Llamar Siguiente */}
              {activeTab === 'queue' && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={callNext}
                  className="py-3 px-5 rounded-xl font-black text-sm bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-slate-950 shadow-lg shadow-amber-400/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Megaphone className="w-5 h-5 fill-current" />
                  <span>Llamar Siguiente</span>
                </button>
              )}

              {activeTab === 'queue' && (
                <button
                  type="button"
                  onClick={refetch}
                  disabled={loading}
                  className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors cursor-pointer"
                  title="Actualizar lista de turnos"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              )}

              {/* Botón Abrir Pantalla TV */}
              <Link
                to={`/display/${slug}`}
                target="_blank"
                className="py-2.5 px-3.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
                title="Abrir Pantalla de Sala de Espera / TV en nueva pestaña"
              >
                <Tv className="w-4 h-4" />
                <span>Abrir Pantalla TV</span>
                <span aria-hidden="true" className="text-blue-300">↗</span>
              </Link>

              <button
                type="button"
                onClick={clearPin}
                className="py-2.5 px-3 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Cerrar sesión de PIN"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cambiar PIN</span>
              </button>
            </div>
          </div>

          {/* Selector de Fecha y Enlace a Agenda Pública */}
          <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            {activeTab === 'queue' ? (
              <div className="flex items-center gap-2">
                <label htmlFor="admin-date" className="text-slate-400 font-semibold flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-blue-400" />
                  Fecha:
                </label>
                <input
                  id="admin-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-medium focus:outline-none focus:border-blue-500"
                />
              </div>
            ) : (
              <span className="text-slate-400 text-xs">
                Administra la oferta de servicios, duración y horarios de apertura.
              </span>
            )}

            <Link
              to={`/b/${slug}`}
              target="_blank"
              className="text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1"
            >
              <span>Abrir agenda pública de clientes</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>

        {/* Pestañas de Navegación del Panel */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'queue'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 border border-blue-500'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
          >
            <Users className="w-4 h-4" />
            <span>Fila en vivo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'settings'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 border border-blue-500'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Servicios y Horarios</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'profile'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20 border border-blue-500'
                : 'bg-slate-900 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Datos de la empresa</span>
          </button>
        </div>

        {/* Vista: Fila en Vivo */}
        {activeTab === 'queue' && (
          <div className="space-y-6">
            {/* Mensaje de Éxito / Llamado */}
            {successMessage && (
              <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2.5 animate-fade-in font-medium">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Error Alert */}
            {error && <ErrorMessage message={error} onRetry={refetch} />}

            {/* Métricas KPI */}
            <AdminStats appointments={appointments} />

            {/* Descarga de Datos de Solicitantes en Excel (.xlsx) */}
            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Exportar Solicitantes a Excel</h3>
                  <p className="text-xs text-slate-400">
                    Descarga el reporte completo con tickets, clientes, servicios y montos (.xlsx).
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-400 font-semibold">Desde:</span>
                  <input
                    type="date"
                    value={exportFrom}
                    onChange={(e) => setExportFrom(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-medium focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-400 font-semibold">Hasta:</span>
                  <input
                    type="date"
                    value={exportTo}
                    onChange={(e) => setExportTo(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-100 text-xs font-medium focus:outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportExcel}
                  className="py-2 px-3.5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  title="Descargar archivo Excel con datos de solicitantes"
                >
                  <Download className="w-4 h-4" />
                  <span>{isExporting ? 'Descargando...' : 'Descargar Excel (.xlsx)'}</span>
                </button>
              </div>
            </div>

            {exportError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                {exportError}
              </div>
            )}

            {/* Filtros de Estado */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
              <Filter className="w-4 h-4 text-slate-500 shrink-0 mr-1" />
              {FILTER_OPTIONS.map((filter) => {
                const isSelected = statusFilter === filter.value;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setStatusFilter(filter.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${isSelected
                        ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-500/20'
                        : 'bg-slate-900 text-slate-400 hover:text-slate-200 border-slate-800 hover:border-slate-700'
                      }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            {/* Lista de Turnos */}
            {loading ? (
              <div className="p-12 rounded-2xl bg-slate-900 border border-slate-800">
                <LoadingSpinner message="Cargando turnos del día..." />
              </div>
            ) : (
              <AdminAppointmentList
                appointments={appointments}
                onUpdateStatus={updateStatus}
                actionLoading={actionLoading}
              />
            )}
          </div>
        )}

        {/* Vista: Servicios y Horarios */}
        {activeTab === 'settings' && (
          <AdminConfigSettings
            slug={slug}
            pin={pin}
            onBusinessUpdated={() => {
              refetch();
              refetchBusiness();
            }}
          />
        )}

        {/* Vista: Datos de la Empresa */}
        {activeTab === 'profile' && (
          <AdminBusinessProfile
            slug={slug}
            pin={pin}
            business={business}
            onBusinessUpdated={() => {
              refetch();
              refetchBusiness();
              fetchBranches();
            }}
          />
        )}
      </main>
    </div>
  );
}
