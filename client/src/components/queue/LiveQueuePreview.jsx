import { Users, Clock, Flame } from 'lucide-react';

export default function LiveQueuePreview({ queueData, currentAppointmentId }) {
  if (!queueData) return null;

  const { inProgress, waitingQueue = [], totalWaiting = 0 } = queueData;

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <Users className="w-4 h-4 text-blue-400" />
          <span>Fila Virtual en Tiempo Real</span>
        </h3>
        <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 font-semibold border border-slate-700">
          {totalWaiting} en espera
        </span>
      </div>

      {/* Turno en Atención */}
      <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-xs">
            <Flame className="w-4 h-4 text-amber-300" />
          </div>
          <div>
            <p className="text-xs text-blue-300 font-medium">Atendiendo ahora:</p>
            {inProgress ? (
              <p className="text-sm font-bold text-white">
                Ticket <span className="font-mono text-amber-300">{inProgress.ticket}</span> — {inProgress.clientName}
              </p>
            ) : (
              <p className="text-xs text-slate-400 italic">Mostrador libre</p>
            )}
          </div>
        </div>
        {inProgress && (
          <span className="text-xs font-semibold px-2 py-1 rounded bg-blue-500/20 text-blue-300">
            {inProgress.serviceName}
          </span>
        )}
      </div>

      {/* Lista de Espera */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Próximos en fila:
        </p>

        {waitingQueue.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-3 italic">
            No hay clientes esperando en este momento.
          </p>
        ) : (
          <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
            {waitingQueue.map((item, idx) => {
              const isMine = item.id === currentAppointmentId;
              return (
                <div
                  key={item.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition-all ${
                    isMine
                      ? 'bg-blue-600/20 border-blue-500 text-white font-bold ring-1 ring-blue-500'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 font-mono text-[10px]">
                      {idx + 1}
                    </span>
                    <span className="font-mono font-bold text-amber-300">{item.ticket}</span>
                    <span className="truncate max-w-[120px] sm:max-w-xs">{item.clientName}</span>
                    {isMine && (
                      <span className="px-1.5 py-0.5 rounded bg-blue-500 text-white text-[10px] font-bold">
                        TÚ
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-slate-400 font-medium">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>~{item.estimatedWaitMinutes} min</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
