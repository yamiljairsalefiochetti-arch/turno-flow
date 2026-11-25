import { Users, Flame, CheckCircle, Calendar } from 'lucide-react';

export default function AdminStats({ appointments = [] }) {
  const waitingCount = appointments.filter((a) => a.status === 'WAITING').length;
  const inProgressCount = appointments.filter((a) => a.status === 'IN_PROGRESS').length;
  const reservedCount = appointments.filter((a) => a.status === 'RESERVED').length;
  const completedCount = appointments.filter((a) => a.status === 'COMPLETED').length;

  const stats = [
    {
      title: 'En Atención',
      count: inProgressCount,
      icon: Flame,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10 border-blue-500/20'
    },
    {
      title: 'En Espera (Fila)',
      count: waitingCount,
      icon: Users,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/20'
    },
    {
      title: 'Por Llegar (Reservados)',
      count: reservedCount,
      icon: Calendar,
      color: 'text-sky-400',
      bg: 'bg-sky-500/10 border-sky-500/20'
    },
    {
      title: 'Completados Hoy',
      count: completedCount,
      icon: CheckCircle,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20'
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.title}
            className={`p-4 rounded-xl border flex items-center justify-between ${item.bg}`}
          >
            <div>
              <p className="text-xs text-slate-400 font-medium">{item.title}</p>
              <p className="text-2xl font-black text-white mt-1">{item.count}</p>
            </div>
            <div className={`p-2.5 rounded-lg bg-slate-900/60 ${item.color}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
