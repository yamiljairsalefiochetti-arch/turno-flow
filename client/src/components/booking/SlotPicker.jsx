import { Clock, AlertTriangle } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import { getTodayDateString } from '../../utils/formatters.js';

export default function SlotPicker({
  selectedDate,
  onDateChange,
  slots,
  selectedSlot,
  onSelectSlot,
  loading,
  closedMessage
}) {
  const minDate = getTodayDateString();

  return (
    <div className="space-y-4">
      {/* Selector de Fecha */}
      <div>
        <label htmlFor="booking-date" className="block text-base font-semibold text-slate-200 mb-2">
          2. Selecciona la fecha
        </label>
        <div className="relative max-w-xs">
          <input
            id="booking-date"
            type="date"
            min={minDate}
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm font-medium"
          />
        </div>
      </div>

      {/* Grilla de Horarios */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-base font-semibold text-slate-200">
            3. Horarios disponibles
          </span>
          {slots.length > 0 && !loading && (
            <span className="text-xs text-slate-400 font-medium">
              {slots.length} turnos libres
            </span>
          )}
        </div>

        {loading ? (
          <div className="p-8 rounded-xl bg-slate-900 border border-slate-800">
            <LoadingSpinner message="Consultando turnos libres..." size="sm" />
          </div>
        ) : closedMessage ? (
          <div className="p-6 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p>{closedMessage}</p>
          </div>
        ) : slots.length === 0 ? (
          <div className="p-8 rounded-xl bg-slate-900 border border-slate-800 text-center text-slate-400 text-sm">
            <Clock className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="font-medium text-slate-300">No hay turnos disponibles para esta fecha</p>
            <p className="text-xs text-slate-500 mt-1">Por favor prueba con otro día o servicio.</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
            {slots.map((slot) => {
              const isSelected = selectedSlot?.time === slot.time;
              return (
                <button
                  key={slot.time}
                  type="button"
                  onClick={() => onSelectSlot(slot)}
                  className={`py-2.5 px-3 rounded-xl text-center text-sm font-semibold transition-all border ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-500/25 ring-2 ring-blue-400'
                      : 'bg-slate-900 text-slate-200 hover:bg-slate-800 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {slot.time}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
