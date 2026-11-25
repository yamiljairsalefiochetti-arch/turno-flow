import { Link } from 'react-router-dom';
import { CheckCircle2, Ticket, Calendar, ArrowRight, RotateCcw } from 'lucide-react';
import { formatDate } from '../../utils/formatters.js';

export default function BookingSuccess({ appointment, onReset }) {
  const ticketCode = appointment.ticket || appointment.queueTicket || 'T-XXX';

  return (
    <div className="max-w-md mx-auto p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-6 shadow-2xl">
      <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/30">
        <CheckCircle2 className="w-8 h-8" />
      </div>

      <div>
        <h2 className="text-2xl font-black text-white tracking-tight">¡Turno Confirmado!</h2>
        <p className="text-sm text-slate-400 mt-1">
          Tu reserva fue registrada con éxito en el sistema.
        </p>
      </div>

      {/* Tarjeta de Ticket */}
      <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-left space-y-3 relative overflow-hidden">
        <div className="absolute top-0 right-0 px-3 py-1 bg-amber-400 text-slate-950 font-black text-xs rounded-bl-lg uppercase tracking-wider">
          Ticket Oficial
        </div>

        <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase tracking-wider">
          <Ticket className="w-4 h-4" />
          <span>Código de Turno</span>
        </div>

        <div className="text-3xl font-black text-white tracking-tight font-mono">
          {ticketCode}
        </div>

        <div className="pt-3 border-t border-slate-800/80 space-y-1.5 text-xs text-slate-300">
          <p>
            <strong className="text-slate-400">Cliente:</strong> {appointment.clientName}
          </p>
          <p>
            <strong className="text-slate-400">Servicio:</strong> {appointment.service?.name}
          </p>
          <p className="flex items-center gap-1.5 text-blue-300 font-medium">
            <Calendar className="w-3.5 h-3.5" />
            <span>{formatDate(appointment.date)} a las {appointment.startTimeLocal} hs</span>
          </p>
        </div>
      </div>

      {/* Botones de Acción */}
      <div className="space-y-2.5">
        <Link
          to={`/ticket/${appointment.id}`}
          className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Ir a Fila Virtual y Ticket en Vivo</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reservar otro turno</span>
          </button>
        )}
      </div>
    </div>
  );
}
