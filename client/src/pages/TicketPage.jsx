import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getAppointmentById, checkInAppointment } from '../services/api.js';
import { useQueueSocket } from '../hooks/useQueueSocket.js';
import Navbar from '../components/common/Navbar.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import ConnectionBadge from '../components/common/ConnectionBadge.jsx';
import LiveQueuePreview from '../components/queue/LiveQueuePreview.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { formatDate } from '../utils/formatters.js';
import {
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Loader2
} from 'lucide-react';

export default function TicketPage() {
  const { appointmentId } = useParams();

  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [checkInLoading, setCheckInLoading] = useState(false);

  // Cargar datos del turno
  const fetchAppointment = useCallback(async () => {
    if (!appointmentId) return;
    try {
      setLoading(true);
      setError(null);
      const data = await getAppointmentById(appointmentId);
      setAppointment(data);
    } catch (err) {
      setError(err.message || 'No se encontró el turno solicitado');
    } finally {
      setLoading(false);
    }
  }, [appointmentId]);

  useEffect(() => {
    fetchAppointment();
  }, [fetchAppointment]);

  // Manejador de evento en tiempo real para este turno
  const handleStatusChange = useCallback((payload) => {
    if (payload.appointmentId === appointmentId) {
      setAppointment((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: payload.newStatus
        };
      });
    }
  }, [appointmentId]);

  // Suscripción Socket.io a la sala del comercio y al canal personal del turno
  const { queueData } = useQueueSocket(
    appointment?.businessSlug,
    appointmentId,
    handleStatusChange
  );

  // Auto check-in del cliente
  const handleCheckIn = async () => {
    try {
      setCheckInLoading(true);
      setError(null);
      await checkInAppointment(appointmentId);
      setAppointment((prev) => ({
        ...prev,
        status: 'WAITING',
        checkInTimeLocal: 'Ahora'
      }));
    } catch (err) {
      setError(err.message || 'Error al realizar el check-in');
    } finally {
      setCheckInLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-4">
          <LoadingSpinner message="Consultando tu turno y posición en fila..." />
        </main>
      </div>
    );
  }

  if (error && !appointment) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-md mx-auto px-4 py-16 text-center space-y-4">
          <ErrorMessage message={error} onRetry={fetchAppointment} />
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-blue-400 font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver al inicio</span>
          </Link>
        </main>
      </div>
    );
  }

  // Calcular métricas en fila a partir de queueData y datos locales
  const myQueueItem = queueData?.waitingQueue?.find((item) => item.id === appointmentId);
  const peopleAhead = myQueueItem
    ? myQueueItem.position - 1
    : (appointment.status === 'WAITING' ? (appointment.peopleAhead ?? 0) : 0);

  const estimatedWaitMinutes = myQueueItem
    ? myQueueItem.estimatedWaitMinutes
    : (appointment.status === 'IN_PROGRESS' ? 0 : peopleAhead * (appointment.serviceDuration || 20));

  const isReserved = appointment.status === 'RESERVED';
  const isWaiting = appointment.status === 'WAITING';
  const isInProgress = appointment.status === 'IN_PROGRESS';
  const isCompleted = appointment.status === 'COMPLETED';
  const isCancelled = appointment.status === 'CANCELLED';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar businessSlug={appointment.businessSlug} businessName={appointment.businessName} />

      <main className="flex-1 max-w-lg mx-auto px-4 py-6 sm:py-8 w-full space-y-5">
        {/* Banner de Llamado: ¡ES TU TURNO! */}
        {isInProgress && (
          <div className="p-5 rounded-2xl bg-blue-600 border border-blue-400 text-white shadow-xl shadow-blue-500/30 text-center space-y-2 animate-bounce">
            <div className="w-12 h-12 rounded-full bg-white/20 mx-auto flex items-center justify-center">
              <BellRing className="w-6 h-6 text-amber-300" />
            </div>
            <h2 className="text-xl font-black tracking-tight">¡ES TU TURNO!</h2>
            <p className="text-xs sm:text-sm text-blue-100 font-medium">
              Por favor dirígete a recepción o sillón de atención en {appointment.businessName}.
            </p>
          </div>
        )}

        {/* Tarjeta Principal del Ticket */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl relative overflow-hidden space-y-6">
          {/* Encabezado del Ticket */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Ticket Virtual
              </span>
              <h1 className="text-lg font-black text-white">{appointment.businessName}</h1>
            </div>
            <ConnectionBadge />
          </div>

          {/* Código de Turno Destacado */}
          <div className="text-center py-4 bg-slate-950/80 rounded-2xl border border-slate-800/80 space-y-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
              Tu Número de Turno
            </p>
            <p className="text-4xl sm:text-5xl font-mono font-black text-amber-300 tracking-wider">
              {appointment.ticket || 'T-XXX'}
            </p>
            <div className="pt-2">
              <StatusBadge status={appointment.status} size="lg" />
            </div>
          </div>

          {/* Métricas de Espera en Vivo (si está en espera o reservado) */}
          {isWaiting && (
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                <Users className="w-4 h-4 text-amber-400 mx-auto mb-1" />
                <p className="text-2xl font-black text-white">{peopleAhead}</p>
                <p className="text-[11px] text-slate-400 font-medium">
                  {peopleAhead === 1 ? 'persona adelante' : 'personas adelante'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-center">
                <Clock className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                <p className="text-2xl font-black text-white">~{estimatedWaitMinutes}m</p>
                <p className="text-[11px] text-slate-400 font-medium">Espera estimada</p>
              </div>
            </div>
          )}

          {/* Botón de Check-in para clientes que llegan al local */}
          {isReserved && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-3">
              <div className="flex items-start gap-3 text-xs text-amber-200">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-300">¿Ya llegaste al establecimiento?</p>
                  <p className="mt-0.5 text-amber-200/90">
                    Haz clic en el botón de abajo para confirmar tu presencia e ingresar inmediatamente a la fila de atención.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={checkInLoading}
                onClick={handleCheckIn}
                className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-slate-950 shadow-lg shadow-amber-400/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {checkInLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Confirmando llegada...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirmar Llegada (Check-in)</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Detalles del Turno */}
          <div className="space-y-2.5 pt-2 border-t border-slate-800 text-xs text-slate-300">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Cliente:</span>
              <span className="font-semibold text-white">{appointment.clientName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Servicio:</span>
              <span className="font-semibold text-white">{appointment.serviceName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Fecha y Hora programada:</span>
              <span className="font-semibold text-blue-300">
                {formatDate(appointment.date)} a las {appointment.startTimeLocal} hs
              </span>
            </div>
            {appointment.checkInTimeLocal && (
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Check-in registrado:</span>
                <span className="font-semibold text-emerald-400">
                  {appointment.checkInTimeLocal} hs
                </span>
              </div>
            )}
          </div>

          {/* Mensaje de completado */}
          {isCompleted && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-400" />
              <p className="font-bold text-emerald-200">Atención Completada</p>
              <p>Tu turno fue atendido con éxito. ¡Gracias por confiar en nosotros!</p>
            </div>
          )}

          {/* Mensaje de cancelado */}
          {isCancelled && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-center">
              <p className="font-bold text-rose-200">Turno Cancelado</p>
              <p className="mt-0.5">Este turno ha sido cancelado en el sistema.</p>
            </div>
          )}
        </div>

        {/* Vista previa de la Fila en Vivo */}
        <LiveQueuePreview
          queueData={queueData}
          currentAppointmentId={appointmentId}
        />

        {/* Acceso para volver o reservar nuevo turno */}
        <div className="text-center pt-2">
          <Link
            to={`/b/${appointment.businessSlug}`}
            className="text-xs text-slate-400 hover:text-slate-200 font-semibold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a la página de {appointment.businessName}</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
