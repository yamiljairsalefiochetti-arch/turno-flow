import { useState, useEffect, useCallback } from 'react';
import {
  getAdminSettings,
  createAdminService,
  updateAdminService,
  updateAdminOperatingHours,
  updateAdminSettings
} from '../../services/api.js';
import { formatCurrency, formatDuration } from '../../utils/formatters.js';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import {
  Clock,
  Plus,
  Pencil,
  Save,
  X,
  CheckCircle2,
  Calendar,
  DollarSign,
  Sliders,
  Store,
  Check
} from 'lucide-react';

const DAYS_OF_WEEK = [
  { day: 1, name: 'Lunes' },
  { day: 2, name: 'Martes' },
  { day: 3, name: 'Miércoles' },
  { day: 4, name: 'Jueves' },
  { day: 5, name: 'Viernes' },
  { day: 6, name: 'Sábado' },
  { day: 0, name: 'Domingo' }
];

export default function AdminConfigSettings({ slug, pin, onBusinessUpdated }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string, section?: string }

  // Estados de datos
  const [businessInfo, setBusinessInfo] = useState({ name: '', slotIntervalMinutes: 15 });
  const [services, setServices] = useState([]);
  const [operatingHours, setOperatingHours] = useState([]);

  // Estados de edición de servicios
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [editFormData, setEditFormData] = useState({ name: '', durationMinutes: 30, price: 0 });
  const [serviceSaving, setServiceSaving] = useState(false);

  // Estados de nuevo servicio
  const [showNewServiceForm, setShowNewServiceForm] = useState(false);
  const [newServiceData, setNewServiceData] = useState({
    name: '',
    durationMinutes: 30,
    price: 0,
    description: ''
  });
  const [creatingService, setCreatingService] = useState(false);

  // Estados de guardado de horarios y ajustes
  const [savingHours, setSavingHours] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Cargar configuración
  const loadConfig = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminSettings(slug, pin);

      setBusinessInfo({
        name: data.name || '',
        slotIntervalMinutes: data.slotIntervalMinutes || 15
      });

      setServices(data.services || []);

      // Normalizar 7 días (0..6)
      const mappedHours = [0, 1, 2, 3, 4, 5, 6].map(d => {
        const found = data.operatingHours?.find(h => h.dayOfWeek === d);
        return found
          ? {
              dayOfWeek: d,
              openTime: found.openTime || '09:00',
              closeTime: found.closeTime || '18:00',
              isClosed: Boolean(found.isClosed)
            }
          : {
              dayOfWeek: d,
              openTime: '09:00',
              closeTime: '18:00',
              isClosed: d === 0 // domingo cerrado por defecto
            };
      });

      setOperatingHours(mappedHours);
    } catch (err) {
      setError(err.message || 'Error al cargar la configuración');
    } finally {
      setLoading(false);
    }
  }, [slug, pin]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const showFeedbackMessage = (message, type = 'success', section = '') => {
    setFeedback({ type, message, section });
    setTimeout(() => {
      setFeedback((current) => (current?.message === message ? null : current));
    }, 4500);
  };

  // ==========================================
  // Manejadores de Servicios
  // ==========================================

  const handleStartEditService = (service) => {
    setEditingServiceId(service.id);
    setEditFormData({
      name: service.name,
      durationMinutes: service.durationMinutes,
      price: service.price
    });
  };

  const handleCancelEditService = () => {
    setEditingServiceId(null);
    setEditFormData({ name: '', durationMinutes: 30, price: 0 });
  };

  const handleSaveEditService = async (serviceId) => {
    if (!editFormData.name.trim()) {
      showFeedbackMessage('El nombre del servicio no puede estar vacío', 'error', 'services');
      return;
    }
    if (Number(editFormData.durationMinutes) < 5) {
      showFeedbackMessage('La duración debe ser de al menos 5 minutos', 'error', 'services');
      return;
    }
    if (Number(editFormData.price) < 0) {
      showFeedbackMessage('El precio no puede ser negativo', 'error', 'services');
      return;
    }

    try {
      setServiceSaving(true);
      const res = await updateAdminService(slug, serviceId, {
        name: editFormData.name.trim(),
        durationMinutes: Number(editFormData.durationMinutes),
        price: Number(editFormData.price)
      }, pin);

      setServices((prev) =>
        prev.map((s) => (s.id === serviceId ? { ...s, ...res.service } : s))
      );
      setEditingServiceId(null);
      showFeedbackMessage('Servicio actualizado exitosamente', 'success', 'services');
      if (onBusinessUpdated) onBusinessUpdated();
    } catch (err) {
      showFeedbackMessage(err.message || 'Error al actualizar el servicio', 'error', 'services');
    } finally {
      setServiceSaving(false);
    }
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    if (!newServiceData.name.trim()) {
      showFeedbackMessage('Ingresa un nombre para el nuevo servicio', 'error', 'services');
      return;
    }
    if (Number(newServiceData.durationMinutes) < 5) {
      showFeedbackMessage('La duración mínima es de 5 minutos', 'error', 'services');
      return;
    }
    if (Number(newServiceData.price) < 0) {
      showFeedbackMessage('El precio no puede ser negativo', 'error', 'services');
      return;
    }

    try {
      setCreatingService(true);
      const res = await createAdminService(slug, {
        name: newServiceData.name.trim(),
        durationMinutes: Number(newServiceData.durationMinutes),
        price: Number(newServiceData.price),
        description: newServiceData.description?.trim() || null
      }, pin);

      setServices((prev) => [...prev, res.service]);
      setNewServiceData({ name: '', durationMinutes: 30, price: 0, description: '' });
      setShowNewServiceForm(false);
      showFeedbackMessage('¡Nuevo servicio agregado con éxito!', 'success', 'services');
      if (onBusinessUpdated) onBusinessUpdated();
    } catch (err) {
      showFeedbackMessage(err.message || 'Error al crear el servicio', 'error', 'services');
    } finally {
      setCreatingService(false);
    }
  };

  // ==========================================
  // Manejadores de Horarios de Atención
  // ==========================================

  const handleHourChange = (dayOfWeek, field, value) => {
    setOperatingHours((prev) =>
      prev.map((item) =>
        item.dayOfWeek === dayOfWeek ? { ...item, [field]: value } : item
      )
    );
  };

  const handleSaveOperatingHours = async () => {
    try {
      setSavingHours(true);
      const res = await updateAdminOperatingHours(slug, operatingHours, pin);
      if (res.operatingHours) {
        setOperatingHours(res.operatingHours);
      }
      showFeedbackMessage('Horarios de atención guardados correctamente', 'success', 'hours');
      if (onBusinessUpdated) onBusinessUpdated();
    } catch (err) {
      showFeedbackMessage(err.message || 'Error al guardar horarios', 'error', 'hours');
    } finally {
      setSavingHours(false);
    }
  };

  // ==========================================
  // Manejadores de Ajustes Generales
  // ==========================================

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!businessInfo.name.trim()) {
      showFeedbackMessage('El nombre del comercio es requerido', 'error', 'settings');
      return;
    }

    try {
      setSavingSettings(true);
      const res = await updateAdminSettings(slug, {
        name: businessInfo.name.trim(),
        slotIntervalMinutes: Number(businessInfo.slotIntervalMinutes)
      }, pin);

      if (res.business) {
        setBusinessInfo({
          name: res.business.name,
          slotIntervalMinutes: res.business.slotIntervalMinutes
        });
      }
      showFeedbackMessage('Ajustes del comercio actualizados', 'success', 'settings');
      if (onBusinessUpdated) onBusinessUpdated();
    } catch (err) {
      showFeedbackMessage(err.message || 'Error al actualizar ajustes', 'error', 'settings');
    } finally {
      setSavingSettings(false);
    }
  };

  if (loading) {
    return (
      <div className="p-12 rounded-2xl bg-slate-900 border border-slate-800">
        <LoadingSpinner message="Cargando configuración del comercio..." />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={loadConfig} />;
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Banner de Feedback Global */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-2.5 font-medium text-sm transition-all shadow-md ${
            feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <X className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* SECCIÓN 1: SERVICIOS Y PRECIOS */}
      <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-amber-400" />
              <h2 className="text-xl font-bold text-white">Servicios y Tarifas</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Administra los servicios ofrecidos, tiempos de duración y precios visibles para los clientes.
            </p>
          </div>

          {!showNewServiceForm && (
            <button
              type="button"
              onClick={() => setShowNewServiceForm(true)}
              className="py-2.5 px-4 rounded-xl font-bold text-xs bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Servicio</span>
            </button>
          )}
        </div>

        {/* Formulario para Crear Nuevo Servicio */}
        {showNewServiceForm && (
          <form
            onSubmit={handleCreateService}
            className="p-5 rounded-xl bg-slate-950 border border-blue-500/30 space-y-4 animate-fade-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-blue-400 flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                Agregar Nuevo Servicio
              </h3>
              <button
                type="button"
                onClick={() => setShowNewServiceForm(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                title="Cerrar formulario"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Nombre del Servicio *</label>
                <input
                  type="text"
                  required
                  placeholder="ej. Corte Clásico"
                  value={newServiceData.name}
                  onChange={(e) => setNewServiceData({ ...newServiceData, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-medium focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Duración (minutos) *</label>
                <input
                  type="number"
                  required
                  min="5"
                  step="5"
                  value={newServiceData.durationMinutes}
                  onChange={(e) =>
                    setNewServiceData({ ...newServiceData, durationMinutes: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-medium focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Precio (ARS $) *</label>
                <input
                  type="number"
                  required
                  min="0"
                  step="100"
                  value={newServiceData.price}
                  onChange={(e) => setNewServiceData({ ...newServiceData, price: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-medium focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-300">Descripción (opcional)</label>
              <input
                type="text"
                placeholder="Breve detalle de lo que incluye el servicio..."
                value={newServiceData.description}
                onChange={(e) => setNewServiceData({ ...newServiceData, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-medium focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowNewServiceForm(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creatingService}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{creatingService ? 'Guardando...' : 'Crear Servicio'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Lista de Servicios Existentes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {services.map((service) => {
            const isEditing = editingServiceId === service.id;

            if (isEditing) {
              return (
                <div
                  key={service.id}
                  className="p-4 rounded-xl bg-slate-950 border border-blue-500/50 space-y-3 ring-1 ring-blue-500/30"
                >
                  <div className="text-xs font-bold text-blue-400">Editando Servicio</div>

                  <div className="space-y-2">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-400">Nombre</label>
                      <input
                        type="text"
                        value={editFormData.name}
                        onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-semibold text-slate-400">Duración (min)</label>
                        <input
                          type="number"
                          min="5"
                          step="5"
                          value={editFormData.durationMinutes}
                          onChange={(e) =>
                            setEditFormData({ ...editFormData, durationMinutes: e.target.value })
                          }
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-slate-400">Precio ($)</label>
                        <input
                          type="number"
                          min="0"
                          step="100"
                          value={editFormData.price}
                          onChange={(e) => setEditFormData({ ...editFormData, price: e.target.value })}
                          className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={handleCancelEditService}
                      disabled={serviceSaving}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveEditService(service.id)}
                      disabled={serviceSaving}
                      className="px-3 py-1 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{serviceSaving ? 'Guardando...' : 'Guardar'}</span>
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={service.id}
                className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700 transition-all flex items-start justify-between gap-3"
              >
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-white text-sm">{service.name}</h4>
                    {service.isActive ? (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        Activo
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                        Inactivo
                      </span>
                    )}
                  </div>

                  {service.description && (
                    <p className="text-xs text-slate-400 line-clamp-1">{service.description}</p>
                  )}

                  <div className="flex items-center gap-4 text-xs font-medium pt-1">
                    <span className="text-slate-300 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-blue-400" />
                      {formatDuration(service.durationMinutes)}
                    </span>
                    <span className="text-amber-300 font-bold">
                      {formatCurrency(service.price)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleStartEditService(service)}
                  className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer"
                  title="Editar precio y duración"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECCIÓN 2: HORARIOS DE ATENCIÓN */}
      <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-400" />
              <h2 className="text-xl font-bold text-white">Horarios de Atención</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Establece las franjas de apertura y cierre para cada día de la semana.
            </p>
          </div>

          <button
            type="button"
            disabled={savingHours}
            onClick={handleSaveOperatingHours}
            className="py-2.5 px-5 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{savingHours ? 'Guardando...' : 'Guardar Horarios'}</span>
          </button>
        </div>

        {/* Grilla de Días 0..6 */}
        <div className="space-y-2.5">
          {DAYS_OF_WEEK.map(({ day, name }) => {
            const schedule = operatingHours.find((h) => h.dayOfWeek === day) || {
              dayOfWeek: day,
              openTime: '09:00',
              closeTime: '18:00',
              isClosed: false
            };

            const isClosed = schedule.isClosed;

            return (
              <div
                key={day}
                className={`p-3.5 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isClosed
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-70'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                {/* Nombre de Día y Toggle Abierto/Cerrado */}
                <div className="flex items-center gap-3 min-w-[150px]">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!isClosed}
                      onChange={(e) => handleHourChange(day, 'isClosed', !e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>

                  <div>
                    <span className="font-bold text-sm text-white block">{name}</span>
                    <span
                      className={`text-[11px] font-semibold ${
                        isClosed ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    >
                      {isClosed ? 'Cerrado' : 'Abierto'}
                    </span>
                  </div>
                </div>

                {/* Selectores de Horas */}
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-400 font-medium">Desde:</span>
                    <input
                      type="time"
                      disabled={isClosed}
                      value={schedule.openTime}
                      onChange={(e) => handleHourChange(day, 'openTime', e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-semibold focus:outline-none focus:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed"
                    />
                  </div>

                  <span className="text-slate-500 text-xs">—</span>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-400 font-medium">Hasta:</span>
                    <input
                      type="time"
                      disabled={isClosed}
                      value={schedule.closeTime}
                      onChange={(e) => handleHourChange(day, 'closeTime', e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-semibold focus:outline-none focus:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECCIÓN 3: AJUSTES GENERALES */}
      <section className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-bold text-white">Ajustes del Comercio</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configura el nombre visible de tu negocio y la granularidad de turnos disponibles.
          </p>
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4 max-w-xl">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-blue-400" />
              Nombre del Comercio
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={businessInfo.name}
              onChange={(e) => setBusinessInfo({ ...businessInfo, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm font-medium focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              Intervalo entre Turnos (Frecuencia de slots)
            </label>
            <select
              value={businessInfo.slotIntervalMinutes}
              onChange={(e) =>
                setBusinessInfo({ ...businessInfo, slotIntervalMinutes: Number(e.target.value) })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-sm font-medium focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value={10}>Cada 10 minutos</option>
              <option value={15}>Cada 15 minutos (Recomendado)</option>
              <option value={20}>Cada 20 minutos</option>
              <option value={30}>Cada 30 minutos</option>
              <option value={45}>Cada 45 minutos</option>
              <option value={60}>Cada 60 minutos</option>
            </select>
            <p className="text-[11px] text-slate-500">
              Determina cada cuántos minutos se ofrecen nuevos horarios de reserva en la agenda pública.
            </p>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="py-2.5 px-5 rounded-xl font-bold text-xs bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{savingSettings ? 'Guardando...' : 'Guardar Ajustes Generales'}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
