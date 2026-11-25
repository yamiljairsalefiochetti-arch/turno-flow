import { Phone, Play, CheckCircle2, UserCheck, XCircle } from 'lucide-react';
import StatusBadge from '../common/StatusBadge.jsx';
import { formatCurrency, formatDuration } from '../../utils/formatters.js';

export default function AdminAppointmentList({
  appointments,
  onUpdateStatus,
  actionLoading
}) {
  if (appointments.length === 0) {
    return (
      <div className="p-12 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400">
        <p className="font-semibold text-slate-200">No se encontraron turnos</p>
        <p className="text-xs text-slate-500 mt-1">
          No hay turnos registrados que coincidan con la fecha o filtro seleccionado.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {appointments.map((app) => {
        const isReserved = app.status === 'RESERVED';
        const isWaiting = app.status === 'WAITING';
        const isInProgress = app.status === 'IN_PROGRESS';
        const isCompleted = app.status === 'COMPLETED';
        const isCancelled = app.status === 'CANCELLED';

        return (
          <div
            key={app.id}
            className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
              isInProgress
                ? 'bg-blue-600/10 border-blue-500/50 shadow-md shadow-blue-500/10 ring-1 ring-blue-500/30'
                : isWaiting
                ? 'bg-slate-900/90 border-amber-500/30'
                : 'bg-slate-900/80 border-slate-800'
            }`}
          >
            {/* Información Principal del Turno */}
            <div className="flex items-start sm:items-center gap-3.5">
              {/* Badge del Ticket */}
              <div className="w-14 h-14 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center shrink-0">
                <span className="text-[10px] uppercase font-bold text-slate-400">TICKET</span>
                <span className="font-mono font-black text-amber-300 text-base">
                  {app.ticket || 'T-XXX'}
                </span>
              </div>

              {/* Datos Cliente y Servicio */}
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-bold text-white text-sm sm:text-base">{app.clientName}</h4>
                  <StatusBadge status={app.status} size="sm" />
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                  <span className="font-medium text-slate-300">{app.serviceName}</span>
                  <span>{formatDuration(app.serviceDuration)}</span>
                  <span className="text-amber-300 font-semibold">{formatCurrency(app.price)}</span>
                  {app.clientPhone && (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Phone className="w-3 h-3" />
                      {app.clientPhone}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-400 font-medium pt-0.5">
                  <span className="text-blue-300">
                    Hora agendada: <strong>{app.startTimeLocal} hs</strong>
                  </span>
                  {app.checkInTimeLocal && (
                    <span className="text-emerald-400">
                      Llegó a las: {app.checkInTimeLocal} hs
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Botones de Cambio de Estado Rápido */}
            <div className="flex items-center flex-wrap gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-slate-800">
              {isReserved && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onUpdateStatus(app.id, 'WAITING')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Registrar llegada del cliente"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Hacer Check-in</span>
                </button>
              )}

              {isWaiting && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onUpdateStatus(app.id, 'IN_PROGRESS')}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Llamar y comenzar atención"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Atender Ahora</span>
                </button>
              )}

              {isInProgress && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onUpdateStatus(app.id, 'COMPLETED')}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  title="Finalizar atención del turno"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Finalizar Turno</span>
                </button>
              )}

              {!isCompleted && !isCancelled && (
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => onUpdateStatus(app.id, 'CANCELLED')}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-400 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  title="Cancelar turno"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cancelar</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
