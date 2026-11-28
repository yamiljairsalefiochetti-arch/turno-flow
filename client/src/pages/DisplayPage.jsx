import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { getDisplayQueue } from '../services/api.js';
import { getSocket, joinBusinessQueue, leaveBusinessQueue } from '../services/socket.js';
import { LogoMark } from '../components/common/Logo.jsx';
import {
  Tv,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Copy,
  Check,
  X,
  Clock,
  Sparkles,
  ArrowRight
} from 'lucide-react';

/**
 * Sonido de aviso suave (chime de dos tonos: Re5 587Hz -> La5 880Hz)
 * implementado con Web Audio API pura sin librerías externas.
 */
function playChimeSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Primer tono (587.33 Hz - D5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.3, now + 0.05);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.6);

    // Segundo tono (880 Hz - A5)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.28);
    gain2.gain.setValueAtTime(0, now + 0.28);
    gain2.gain.linearRampToValueAtTime(0.35, now + 0.33);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.28);
    osc2.stop(now + 0.95);
  } catch (err) {
    console.warn('Audio Web API bloqueado o no disponible:', err);
  }
}

export default function DisplayPage() {
  const { slug } = useParams();

  // Estados de datos
  const [data, setData] = useState({
    businessName: '',
    inProgress: [],
    waiting: []
  });
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(true);
  const [currentTime, setCurrentTime] = useState('');

  // Estados de controles y UI
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundNotice, setSoundNotice] = useState(null);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Referencia para rastrear el ID del último turno llamado y activar sonido
  const prevInProgressIdRef = useRef(null);

  // Reloj en tiempo real (HH:mm:ss)
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // Carga de datos del display
  const fetchDisplay = useCallback(async () => {
    if (!slug) return;
    try {
      const res = await getDisplayQueue(slug);
      setData(res);

      // Si hay un turno nuevo en progreso, reproducir campanilla
      const currentFirstId = res.inProgress?.[0]?.id;
      if (
        currentFirstId &&
        prevInProgressIdRef.current &&
        prevInProgressIdRef.current !== currentFirstId
      ) {
        if (soundEnabled) {
          playChimeSound();
        }
      }
      prevInProgressIdRef.current = currentFirstId;
    } catch (err) {
      console.warn('Error fetching display data:', err);
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  }, [slug, soundEnabled]);

  useEffect(() => {
    fetchDisplay();
  }, [fetchDisplay]);

  // Suscripción a Socket.io en tiempo real
  useEffect(() => {
    if (!slug) return;

    const socket = getSocket();

    const handleConnect = () => {
      setIsConnected(true);
      joinBusinessQueue(slug);
      fetchDisplay();
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    setIsConnected(socket.connected);
    joinBusinessQueue(slug);

    // Escuchar eventos de actualización
    const handleUpdate = () => {
      fetchDisplay();
    };

    const handleStatusChanged = (payload) => {
      fetchDisplay();
      if (payload?.newStatus === 'IN_PROGRESS' && soundEnabled) {
        playChimeSound();
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('display:updated', handleUpdate);
    socket.on('queue:updated', handleUpdate);
    socket.on('appointment:status-changed', handleStatusChanged);

    return () => {
      leaveBusinessQueue(slug);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('display:updated', handleUpdate);
      socket.off('queue:updated', handleUpdate);
      socket.off('appointment:status-changed', handleStatusChanged);
    };
  }, [slug, fetchDisplay, soundEnabled]);

  // Ocultar controles automáticamente tras inactividad del mouse
  useEffect(() => {
    let timer;
    const resetControlsTimer = () => {
      setShowControls(true);
      clearTimeout(timer);
      timer = setTimeout(() => {
        setShowControls(false);
      }, 3500);
    };

    window.addEventListener('mousemove', resetControlsTimer);
    window.addEventListener('touchstart', resetControlsTimer);
    window.addEventListener('keydown', resetControlsTimer);

    resetControlsTimer();

    return () => {
      window.removeEventListener('mousemove', resetControlsTimer);
      window.removeEventListener('touchstart', resetControlsTimer);
      window.removeEventListener('keydown', resetControlsTimer);
      clearTimeout(timer);
    };
  }, []);

  // Control de Pantalla Completa
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        } else if (document.documentElement.webkitRequestFullscreen) {
          await document.documentElement.webkitRequestFullscreen();
        }
        setIsFullscreen(true);
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
        setIsFullscreen(false);
      }
    } catch (err) {
      setFullscreenNotice('Pantalla completa restringida por el navegador. Puedes presionar F11.');
      setTimeout(() => setFullscreenNotice(null), 4000);
    }
  };

  // Control de Sonido
  const toggleSound = () => {
    if (!soundEnabled) {
      playChimeSound();
      setSoundEnabled(true);
      setSoundNotice('Sonido activado. Sonará una campanilla al llamar cada nuevo turno.');
      setTimeout(() => setSoundNotice(null), 3500);
    } else {
      setSoundEnabled(false);
      setSoundNotice('Sonido silenciado.');
      setTimeout(() => setSoundNotice(null), 2500);
    }
  };

  const copyDisplayUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  const currentCalled = data.inProgress?.[0] || null;
  const waitingList = data.waiting || [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col select-none overflow-hidden relative font-sans">
      {/* Aviso de reconexión visible y discreto */}
      {!isConnected && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs sm:text-sm font-bold px-4 py-2 rounded-full flex items-center gap-2 shadow-lg backdrop-blur-md animate-pulse">
          <WifiOff className="w-4 h-4 text-amber-400" />
          <span>Reconectando con mostrador... Resincronizando automáticamente</span>
        </div>
      )}

      {/* Notificación flotante de sonido o pantalla completa */}
      {(soundNotice || fullscreenNotice) && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-blue-600/90 text-white text-xs sm:text-sm font-semibold px-4 py-2 rounded-xl shadow-xl backdrop-blur-md animate-fade-in flex items-center gap-2">
          <span>{soundNotice || fullscreenNotice}</span>
        </div>
      )}

      {/* Cabecera Superior TV */}
      <header className="px-6 sm:px-10 py-5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-ping" />
          <div>
            <h1 className="text-xl sm:text-3xl font-black text-white tracking-wide">
              {data.businessName || slug}
            </h1>
            <p className="text-xs sm:text-sm font-semibold text-blue-400 uppercase tracking-widest mt-0.5">
              Pantalla de Sala de Espera
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          {/* Reloj Digital Grande */}
          <div className="flex items-center gap-2 bg-slate-950/80 px-4 py-2 rounded-xl border border-slate-800">
            <Clock className="w-4 h-4 text-amber-400" />
            <span className="font-mono font-bold text-lg sm:text-2xl text-amber-300">
              {currentTime}
            </span>
          </div>

          {/* Indicador de Conexión en vivo */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-950 border border-slate-800 text-slate-300">
            {isConnected ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">En Vivo</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-400">Reconectando</span>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Contenido Principal: Grilla TV de Alto Contraste */}
      <main className="flex-1 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch overflow-hidden">
        {/* PANEL PRINCIPAL: TURNO ATENDIENDO AHORA (7 columnas) */}
        <section className="lg:col-span-7 rounded-3xl bg-slate-900/95 border-2 border-amber-400/40 p-6 sm:p-10 flex flex-col justify-between shadow-2xl shadow-amber-400/5 relative overflow-hidden">
          {/* Resplandor decorativo */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />

          {/* Etiqueta de cabecera de turno llamado */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-4 w-4 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-amber-500"></span>
              </span>
              <span className="text-sm sm:text-base font-black tracking-widest uppercase text-amber-400">
                Atendiendo Ahora
              </span>
            </div>

            <span className="text-xs font-bold px-3 py-1 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 uppercase">
              Mostrador Principal
            </span>
          </div>

          {/* Tarjeta Gigante del Turno Actual */}
          <div className="my-auto py-8 sm:py-12 text-center space-y-4">
            {currentCalled ? (
              <div className="space-y-4 animate-fade-in">
                <span className="text-xs sm:text-sm uppercase font-bold text-slate-400 tracking-wider">
                  NÚMERO DE TICKET
                </span>
                <div className="text-8xl sm:text-9xl md:text-[11rem] font-black font-mono text-amber-300 drop-shadow-[0_10px_20px_rgba(252,231,98,0.25)] tracking-wider leading-none">
                  {currentCalled.ticketNumber}
                </div>

                <div className="pt-4 space-y-1">
                  <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
                    {currentCalled.service?.name}
                  </h2>
                  <p className="text-sm sm:text-lg text-slate-400 font-medium">
                    Por favor acércate al puesto de atención.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 py-8">
                <div className="text-6xl sm:text-8xl font-black font-mono text-slate-700 tracking-wider">
                  — — —
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-300">
                  Esperando próximo llamado
                </h2>
                <p className="text-sm sm:text-base text-slate-500">
                  Los turnos en atención aparecerán automáticamente aquí.
                </p>
              </div>
            )}
          </div>

          {/* Pie del Panel Principal */}
          <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs sm:text-sm text-slate-400">
            <span className="flex items-center gap-1.5 font-semibold text-slate-300">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Sincronizado en tiempo real
            </span>
            <span className="flex items-center gap-2 font-semibold text-slate-300">
              <LogoMark className="w-5 h-5" />
              TurnoFlow Pantalla TV
            </span>
          </div>
        </section>

        {/* PANEL SECUNDARIO: PRÓXIMOS EN FILA (5 columnas) */}
        <section className="lg:col-span-5 rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 flex flex-col justify-between shadow-xl overflow-hidden">
          <div className="border-b border-slate-800 pb-4 flex items-center justify-between">
            <h2 className="text-base sm:text-xl font-black text-white uppercase tracking-wider flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              Próximos en Espera
            </h2>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {waitingList.length} en fila
            </span>
          </div>

          {/* Lista de Turnos en Espera */}
          <div className="flex-1 my-4 space-y-3 overflow-y-auto pr-1">
            {waitingList.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500 space-y-2">
                <p className="text-base sm:text-lg font-bold text-slate-400">
                  Fila virtual vacía
                </p>
                <p className="text-xs sm:text-sm">
                  No hay turnos pendientes en espera actualmente.
                </p>
              </div>
            ) : (
              waitingList.slice(0, 5).map((app, index) => {
                const isNext = index === 0;
                return (
                  <div
                    key={app.id}
                    className={`p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                      isNext
                        ? 'bg-blue-600/15 border-blue-500/50 shadow-md shadow-blue-500/10'
                        : 'bg-slate-950/80 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      {/* Posición */}
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                          isNext
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        #{index + 1}
                      </div>

                      {/* Ticket y Servicio */}
                      <div>
                        <div className="font-mono font-black text-xl sm:text-2xl text-white">
                          {app.ticketNumber}
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-slate-400 line-clamp-1">
                          {app.service?.name}
                        </div>
                      </div>
                    </div>

                    {isNext && (
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/30 whitespace-nowrap">
                        Siguiente
                      </span>
                    )}
                  </div>
                );
              })
            )}

            {waitingList.length > 5 && (
              <p className="text-center text-xs text-slate-500 pt-1">
                + {waitingList.length - 5} turnos más agendados hoy
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 text-center text-xs text-slate-500">
            Escanea tu ticket o confirma tu llegada al establecimiento.
          </div>
        </section>
      </main>

      {/* BARRA DE CONTROLES FLOTANTE Y DISCRETA (Se oculta tras inactividad) */}
      <div
        className={`fixed bottom-6 right-6 z-40 transition-all duration-500 ${
          showControls ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'
        }`}
      >
        <div className="p-2 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-2xl backdrop-blur-md flex items-center gap-2">
          {/* Botón Pantalla Completa */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-2 text-xs font-bold cursor-pointer"
            title="Alternar Pantalla Completa"
          >
            {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {isFullscreen ? 'Salir' : 'Pantalla Completa'}
            </span>
          </button>

          {/* Botón Activar / Silenciar Sonido */}
          <button
            type="button"
            onClick={toggleSound}
            className={`p-3 rounded-xl transition-all flex items-center gap-2 text-xs font-bold cursor-pointer ${
              soundEnabled
                ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
            title={soundEnabled ? 'Silenciar campanilla' : 'Activar campanilla sonora'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {soundEnabled ? 'Sonido Activo' : 'Activar Sonido'}
            </span>
          </button>

          {/* Botón Conectar a TV */}
          <button
            type="button"
            onClick={() => setShowConnectModal(true)}
            className="p-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-all flex items-center gap-2 text-xs shadow-md shadow-amber-400/20 cursor-pointer"
            title="Instrucciones para proyectar en TV"
          >
            <Tv className="w-4 h-4" />
            <span>Conectar a TV</span>
          </button>
        </div>
      </div>

      {/* MODAL CLARO: CONECTAR A TV */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Tv className="w-6 h-6 text-amber-400" />
                <h3 className="text-xl font-black text-white">Cómo proyectar en TV</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowConnectModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs sm:text-sm text-slate-300">
              {/* Opción 1: Transmisión inalámbrica */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] flex items-center justify-center font-bold">1</span>
                  <span>Transmitir pestaña (Chromecast / AirPlay)</span>
                </div>
                <p className="text-slate-400 pl-6">
                  En el menú de Chrome o Edge (los 3 puntos ⋮ en la esquina superior), selecciona <strong>"Transmitir..."</strong> y elige tu Smart TV o Chromecast.
                </p>
              </div>

              {/* Opción 2: URL directa en Smart TV */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] flex items-center justify-center font-bold">2</span>
                  <span>Abrir en navegador de tu Smart TV</span>
                </div>
                <p className="text-slate-400 pl-6">
                  Abre la app de Navegador Web en tu Smart TV (Samsung, LG, Android TV) e ingresa directamente este enlace:
                </p>
                <div className="pl-6 flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={window.location.href}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={copyDisplayUrl}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUrl ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
              </div>

              {/* Opción 3: Cable HDMI */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[11px] flex items-center justify-center font-bold">3</span>
                  <span>Cable HDMI a monitor secundario</span>
                </div>
                <p className="text-slate-400 pl-6">
                  Conecta un cable HDMI de tu PC a la TV, arrastra esta pestaña a la pantalla de la TV y presiona <strong>F11</strong> para pantalla completa.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowConnectModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
