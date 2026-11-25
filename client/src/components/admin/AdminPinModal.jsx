import { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';

export default function AdminPinModal({ slug, onSubmitPin, defaultPin = '1234', error }) {
  const [pinInput, setPinInput] = useState(defaultPin);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pinInput.trim()) {
      onSubmitPin(pinInput.trim());
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full p-6 sm:p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-6 shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-blue-600/20 text-blue-400 mx-auto flex items-center justify-center border border-blue-500/30">
          <KeyRound className="w-7 h-7" />
        </div>

        <div>
          <h2 className="text-xl font-bold text-white tracking-tight">
            Acceso Administrativo
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Ingresa el PIN de seguridad del comercio <strong className="text-slate-200">"{slug}"</strong> para gestionar la fila y turnos.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <input
              type="password"
              inputMode="numeric"
              required
              maxLength={8}
              placeholder="Ej. 1234"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="w-full text-center tracking-[0.5em] text-2xl font-mono py-3 px-4 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <p className="text-[11px] text-amber-400/90 bg-amber-400/10 py-1.5 px-3 rounded-lg border border-amber-400/20">
            💡 Nota del seed de prueba: El PIN por defecto es <strong>1234</strong>
          </p>

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Ingresar al Panel</span>
          </button>
        </form>
      </div>
    </div>
  );
}
