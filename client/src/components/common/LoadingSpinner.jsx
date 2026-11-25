import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ message = 'Cargando datos...', size = 'md' }) {
  const iconSize = size === 'sm' ? 'w-5 h-5' : size === 'lg' ? 'w-10 h-10' : 'w-7 h-7';

  return (
    <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400 gap-3">
      <Loader2 className={`${iconSize} animate-spin text-blue-500`} />
      {message && <p className="text-sm font-medium">{message}</p>}
    </div>
  );
}
