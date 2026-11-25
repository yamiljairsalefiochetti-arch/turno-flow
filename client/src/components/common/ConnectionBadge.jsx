import { useSocket } from '../../hooks/useSocket.js';

export default function ConnectionBadge({ className = '' }) {
  const { isConnected, connectionStatus } = useSocket();

  let text = 'En vivo';
  let badgeColor = 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
  let dotColor = 'bg-emerald-400';

  if (connectionStatus === 'connecting') {
    text = 'Reconectando...';
    badgeColor = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    dotColor = 'bg-amber-400 animate-pulse';
  } else if (!isConnected) {
    text = 'Sin conexión';
    badgeColor = 'text-rose-400 bg-rose-500/10 border-rose-500/20';
    dotColor = 'bg-rose-400';
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${badgeColor} ${className}`}
      title={isConnected ? 'Conectado a Socket.io en tiempo real' : 'Esperando conexión con el servidor'}
    >
      <span className={`w-2 h-2 rounded-full ${dotColor}`} />
      <span className="hidden xs:inline">{text}</span>
    </div>
  );
}
