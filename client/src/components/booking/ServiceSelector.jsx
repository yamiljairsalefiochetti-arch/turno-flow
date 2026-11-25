import { Clock, CheckCircle2 } from 'lucide-react';
import { formatCurrency, formatDuration } from '../../utils/formatters.js';

export default function ServiceSelector({ services, selectedServiceId, onSelectService }) {
  if (!services || services.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center text-slate-400">
        <p>No hay servicios activos disponibles en este comercio.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-200">1. Selecciona un servicio</h2>
        <span className="text-xs text-slate-400">{services.length} disponibles</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {services.map((service) => {
          const isSelected = selectedServiceId === service.id;
          return (
            <button
              key={service.id}
              type="button"
              onClick={() => onSelectService(service)}
              className={`p-4 rounded-xl text-left transition-all border flex flex-col justify-between relative ${
                isSelected
                  ? 'bg-blue-600/10 border-blue-500 shadow-md shadow-blue-500/10 ring-1 ring-blue-500'
                  : 'bg-slate-900/80 hover:bg-slate-800/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-100 text-sm">{service.name}</h3>
                  {isSelected && (
                    <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                  )}
                </div>
                {service.description && (
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                    {service.description}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-slate-400 font-medium">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  {formatDuration(service.durationMinutes)}
                </span>
                <span className="font-bold text-amber-300">
                  {formatCurrency(service.price)}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
