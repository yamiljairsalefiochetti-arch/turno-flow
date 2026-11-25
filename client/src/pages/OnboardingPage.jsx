import { useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Calendar,
  ShieldCheck,
  ClipboardCheck,
  Copy,
  CheckCheck,
  ArrowLeft,
  Clock,
  Zap,
  Plus,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Info,
  MapPin,
  Phone,
  Mail,
  Network,
  Store
} from 'lucide-react';
import Navbar from '../components/common/Navbar.jsx';
import { createBusiness } from '../services/platform.js';
import { ApiError } from '../services/api.js';

// ---- Helpers ----------------------------------------------------------------

const DAYS = [
  { label: 'Dom', value: 0 },
  { label: 'Lun', value: 1 },
  { label: 'Mar', value: 2 },
  { label: 'Mié', value: 3 },
  { label: 'Jue', value: 4 },
  { label: 'Vie', value: 5 },
  { label: 'Sáb', value: 6 }
];

const DEFAULT_HOURS = {
  openTime: '09:00',
  closeTime: '18:00',
  isClosed: false
};

function buildDefaultSchedule(preset = 'lun-vie') {
  return DAYS.map(({ value }) => {
    const isWeekend = value === 0 || value === 6;
    const isSaturday = value === 6;
    let isClosed = false;

    if (preset === 'lun-vie') isClosed = isWeekend;
    if (preset === 'lun-sab') isClosed = value === 0;

    return {
      dayOfWeek: value,
      openTime: DEFAULT_HOURS.openTime,
      closeTime: DEFAULT_HOURS.closeTime,
      isClosed
    };
  });
}

function slugify(text) {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function CopyButton({ value }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };
  return (
    <button
      onClick={handleCopy}
      className="ml-2 p-1 rounded-md text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors cursor-pointer"
      title="Copiar"
      type="button"
    >
      {copied ? <CheckCheck className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}

// ---- Componente principal ---------------------------------------------------

export default function OnboardingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const copyFromParam = searchParams.get('copyFrom') || '';
  const groupKeyParam = searchParams.get('groupKey') || '';
  const brandNameParam = searchParams.get('brandName') || '';

  // Estado del formulario
  const [platformKey, setPlatformKey] = useState(
    () => sessionStorage.getItem('turnoflow_platform_key') || ''
  );
  const [showKey, setShowKey] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugManual, setSlugManual] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [timezone, setTimezone] = useState('America/Argentina/Mendoza');
  const [slotIntervalMinutes, setSlotIntervalMinutes] = useState(15);
  const [schedulePreset, setSchedulePreset] = useState('lun-vie');
  const [operatingHours, setOperatingHours] = useState(() => buildDefaultSchedule('lun-vie'));

  // Datos de contacto y sucursal
  const [brandName, setBrandName] = useState(brandNameParam);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [groupKey, setGroupKey] = useState(groupKeyParam);
  const [copyFromSlug, setCopyFromSlug] = useState(copyFromParam);

  // Servicio inicial
  const [serviceName, setServiceName] = useState('');
  const [serviceDuration, setServiceDuration] = useState(30);
  const [servicePrice, setServicePrice] = useState(0);

  // Estado de la solicitud
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState(null); // { business, slug }

  // ---- Handlers --------------------------------------------------------------

  const handleNameChange = useCallback((val) => {
    setName(val);
    if (!slugManual) {
      setSlug(slugify(val));
    }
  }, [slugManual]);

  const handleSlugChange = useCallback((val) => {
    const clean = slugify(val) || val.toLowerCase().replace(/[^a-z0-9-]/g, '');
    setSlug(clean);
    setSlugManual(true);
  }, []);

  const handlePreset = useCallback((preset) => {
    setSchedulePreset(preset);
    setOperatingHours(buildDefaultSchedule(preset));
  }, []);

  const updateHour = useCallback((dayOfWeek, field, value) => {
    setOperatingHours(prev =>
      prev.map(h => h.dayOfWeek === dayOfWeek ? { ...h, [field]: value } : h)
    );
  }, []);

  const handlePlatformKeyChange = useCallback((val) => {
    setPlatformKey(val);
    sessionStorage.setItem('turnoflow_platform_key', val);
  }, []);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setError(null);

    if (!platformKey.trim()) {
      setError('La clave maestra de plataforma es requerida.');
      return;
    }
    if (!copyFromSlug.trim() && !serviceName.trim()) {
      setError('El nombre del servicio inicial es requerido (o indica una sucursal origen para clonar).');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        brandName: brandName.trim() || undefined,
        slug: slug.trim() || undefined,
        timezone,
        slotIntervalMinutes: Number(slotIntervalMinutes),
        adminPin,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        groupKey: groupKey.trim() || undefined,
        copyFromSlug: copyFromSlug.trim() || undefined,
        operatingHours,
        services: serviceName.trim()
          ? [
              {
                name: serviceName.trim(),
                durationMinutes: Number(serviceDuration),
                price: Number(servicePrice)
              }
            ]
          : undefined
      };

      const result = await createBusiness(payload, platformKey.trim());
      setCreated(result.business);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Error inesperado al crear el comercio.');
      }
    } finally {
      setLoading(false);
    }
  }, [
    platformKey, name, brandName, slug, timezone, slotIntervalMinutes,
    adminPin, operatingHours, serviceName, serviceDuration, servicePrice,
    phone, email, address, groupKey, copyFromSlug
  ]);

  // ---- Pantalla de éxito -----------------------------------------------------

  if (created) {
    const origin = window.location.origin;
    const bookingUrl = `${origin}/b/${created.slug}`;
    const adminUrl = `${origin}/admin/${created.slug}`;

    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-2xl mx-auto px-4 py-10 w-full flex items-center">
          <div className="w-full space-y-6">
            {/* Encabezado de éxito */}
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 mb-2">
                <ClipboardCheck className="w-8 h-8 text-emerald-400" />
              </div>
              <h1 className="text-2xl font-black text-white">¡Comercio creado!</h1>
              <p className="text-sm text-slate-400">
                <span className="text-white font-semibold">{created.name}</span> está listo en TurnoFlow.
              </p>
            </div>

            {/* Resumen de accesos */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden divide-y divide-slate-800">
              {/* Slug / ID */}
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-mono uppercase tracking-wide mb-0.5">Identificador (Slug)</p>
                  <p className="text-sm font-bold text-white font-mono">{created.slug}</p>
                </div>
                <CopyButton value={created.slug} />
              </div>

              {/* PIN */}
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 font-mono uppercase tracking-wide mb-0.5">PIN de Administración</p>
                  <p className="text-sm font-bold text-amber-300 font-mono tracking-widest">{created.adminPin}</p>
                </div>
                <CopyButton value={created.adminPin} />
              </div>

              {/* Reserva pública */}
              <div className="p-4 space-y-2">
                <p className="text-xs text-slate-500 font-mono uppercase tracking-wide">Reserva Pública</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs text-blue-400 bg-slate-950 rounded-lg px-3 py-2 truncate font-mono">
                    {bookingUrl}
                  </code>
                  <CopyButton value={bookingUrl} />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/b/${created.slug}`)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Abrir Reserva
                  </button>
                </div>
              </div>

              {/* Panel admin */}
              <div className="p-4 space-y-2">
                <p className="text-xs text-slate-500 font-mono uppercase tracking-wide">Panel Admin / Fila</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs text-emerald-400 bg-slate-950 rounded-lg px-3 py-2 truncate font-mono">
                    {adminUrl}
                  </code>
                  <CopyButton value={adminUrl} />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/${created.slug}`)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                    Abrir Panel Admin
                  </button>
                </div>
              </div>
            </div>

            {/* Acciones finales */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => navigate('/')}
                className="flex-1 py-3 rounded-xl text-sm font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver al Inicio
              </button>
              <button
                type="button"
                onClick={() => { setCreated(null); setName(''); setSlug(''); setSlugManual(false); setAdminPin(''); setServiceName(''); setServicePrice(0); setServiceDuration(30); setError(null); setOperatingHours(buildDefaultSchedule('lun-vie')); }}
                className="flex-1 py-3 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Crear otro comercio
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // ---- Formulario de alta ----------------------------------------------------

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-2xl mx-auto px-4 py-8 w-full">
        {/* Encabezado */}
        <div className="mb-8 space-y-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors mb-4 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver al inicio
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-white leading-tight">Alta de Comercio</h1>
              <p className="text-xs text-slate-400">Registrá un nuevo establecimiento en TurnoFlow</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* Sección: Acceso de plataforma */}
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              Autenticación de Plataforma
            </h2>
            <div>
              <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                Clave maestra <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={platformKey}
                  onChange={(e) => handlePlatformKeyChange(e.target.value)}
                  placeholder="x-platform-key (guardada en sesión)"
                  required
                  className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                <Info className="w-3 h-3 shrink-0" />
                Se guarda en <code className="font-mono">sessionStorage</code> durante esta sesión.
              </p>
            </div>
          </section>

          {/* Sección: Datos del comercio */}
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-400" />
              Datos del Comercio
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nombre */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Nombre <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="ej. Barbería El Bigote"
                  required
                  minLength={2}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Slug */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Slug (identificador URL)
                </label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  placeholder="ej. barberia-el-bigote"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono"
                />
                {slug && (
                  <p className="text-[11px] text-slate-500 mt-1 font-mono">/b/{slug}</p>
                )}
              </div>

              {/* PIN */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  PIN de administración <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value)}
                    placeholder="Mín. 4 caracteres"
                    required
                    minLength={4}
                    className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono tracking-widest"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Zona horaria */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Zona horaria
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                >
                  <option value="America/Argentina/Buenos_Aires">Buenos Aires / CABA</option>
                  <option value="America/Argentina/Mendoza">Mendoza / Cuyo</option>
                  <option value="America/Argentina/Cordoba">Córdoba / NOA</option>
                  <option value="America/Argentina/Salta">Salta / Jujuy</option>
                  <option value="America/Argentina/Tucuman">Tucumán</option>
                  <option value="America/Argentina/Ushuaia">Ushuaia / TDF</option>
                  <option value="America/Argentina/Catamarca">Catamarca / La Rioja</option>
                  <option value="America/Argentina/San_Juan">San Juan</option>
                  <option value="America/Argentina/San_Luis">San Luis</option>
                  <option value="America/Argentina/Rio_Gallegos">Río Gallegos</option>
                </select>
              </div>

              {/* Intervalo de slots */}
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1.5 font-medium flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Intervalo de turnos
                </label>
                <div className="flex gap-2 flex-wrap">
                  {[10, 15, 20, 30, 45, 60].map(min => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setSlotIntervalMinutes(min)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                        slotIntervalMinutes === min
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {min} min
                    </button>
                  ))}
                </div>
              </div>

              {/* Dirección Física */}
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1.5 font-medium flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-blue-400" />
                  Dirección física (opcional)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="ej. Av. Corrientes 1234, CABA"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Teléfono */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-blue-400" />
                  Teléfono de contacto (opcional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="ej. +54 11 4455-6677"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-blue-400" />
                  Email de contacto (opcional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ej. contacto@comercio.com"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Nombre de marca */}
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1.5 font-medium flex items-center gap-1">
                  <Store className="w-3.5 h-3.5 text-amber-400" />
                  Nombre de marca (brandName opcional)
                </label>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="ej. Barbería El Bigote"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                />
              </div>

              {/* Clave de grupo de sucursales */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium flex items-center gap-1">
                  <Network className="w-3.5 h-3.5 text-amber-400" />
                  Grupo de sucursales (groupKey opcional)
                </label>
                <input
                  type="text"
                  value={groupKey}
                  onChange={(e) => setGroupKey(e.target.value)}
                  placeholder="ej. barberia-el-bigote"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 font-mono"
                />
              </div>

              {/* Clonar desde sucursal existente */}
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium flex items-center gap-1">
                  <Store className="w-3.5 h-3.5 text-amber-400" />
                  Clonar desde sucursal (copyFromSlug opcional)
                </label>
                <input
                  type="text"
                  value={copyFromSlug}
                  onChange={(e) => setCopyFromSlug(e.target.value)}
                  placeholder="ej. barberia-el-bigote"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 font-mono"
                />
              </div>

              {copyFromSlug && (
                <div className="sm:col-span-2 p-3 rounded-xl bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs flex items-center gap-2">
                  <Store className="w-4 h-4 shrink-0 text-amber-400" />
                  <span>
                    Clonando servicios y horarios base desde <strong>{copyFromSlug}</strong>. No es obligatorio crear un nuevo servicio inicial.
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Sección: Horarios */}
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400" />
                Horarios de Atención
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handlePreset('lun-vie')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    schedulePreset === 'lun-vie'
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  Lun – Vie
                </button>
                <button
                  type="button"
                  onClick={() => handlePreset('lun-sab')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    schedulePreset === 'lun-sab'
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  Lun – Sáb
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {operatingHours.map((h) => {
                const day = DAYS.find(d => d.value === h.dayOfWeek);
                return (
                  <div
                    key={h.dayOfWeek}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 border transition-colors ${
                      h.isClosed
                        ? 'bg-slate-950/50 border-slate-800/50 opacity-60'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    {/* Día */}
                    <span className="w-8 text-xs font-bold text-slate-300 shrink-0">{day?.label}</span>

                    {/* Toggle cerrado */}
                    <label className="flex items-center gap-1.5 cursor-pointer select-none shrink-0">
                      <input
                        type="checkbox"
                        checked={!h.isClosed}
                        onChange={(e) => updateHour(h.dayOfWeek, 'isClosed', !e.target.checked)}
                        className="sr-only"
                      />
                      <div
                        className={`w-8 h-4 rounded-full transition-colors ${h.isClosed ? 'bg-slate-700' : 'bg-blue-600'}`}
                        onClick={() => updateHour(h.dayOfWeek, 'isClosed', !h.isClosed)}
                      >
                        <div className={`w-3 h-3 rounded-full bg-white m-0.5 transition-transform ${h.isClosed ? '' : 'translate-x-4'}`} />
                      </div>
                      <span className="text-xs text-slate-500">{h.isClosed ? 'Cerrado' : 'Abierto'}</span>
                    </label>

                    {/* Horarios */}
                    {!h.isClosed && (
                      <div className="flex items-center gap-2 ml-auto">
                        <input
                          type="time"
                          value={h.openTime}
                          onChange={(e) => updateHour(h.dayOfWeek, 'openTime', e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                        />
                        <span className="text-slate-600 text-xs">–</span>
                        <input
                          type="time"
                          value={h.closeTime}
                          onChange={(e) => updateHour(h.dayOfWeek, 'closeTime', e.target.value)}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Sección: Servicio inicial */}
          <section className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400" />
              {copyFromSlug ? 'Servicio Inicial (opcional si clonas de otra sucursal)' : 'Servicio Inicial'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-3">
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Nombre del servicio {!copyFromSlug && <span className="text-red-400">*</span>}
                </label>
                <input
                  type="text"
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  placeholder={copyFromSlug ? `Opcional (se clonarán servicios de ${copyFromSlug})` : 'ej. Corte de cabello'}
                  required={!copyFromSlug}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Duración (min) {!copyFromSlug && <span className="text-red-400">*</span>}
                </label>
                <input
                  type="number"
                  value={serviceDuration}
                  onChange={(e) => setServiceDuration(Number(e.target.value))}
                  min="5"
                  step="5"
                  required={!copyFromSlug}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-medium">
                  Precio ($)
                </label>
                <input
                  type="number"
                  value={servicePrice}
                  onChange={(e) => setServicePrice(Number(e.target.value))}
                  min="0"
                  step="100"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </section>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Botón submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl text-sm font-black bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Creando comercio…
              </>
            ) : (
              <>
                <Building2 className="w-4 h-4" />
                Crear Comercio
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
