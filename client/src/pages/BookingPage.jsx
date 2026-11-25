import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useBusiness } from '../hooks/useBusiness.js';
import { useAvailability } from '../hooks/useAvailability.js';
import { createAppointment, getBusinessBranches } from '../services/api.js';
import Navbar from '../components/common/Navbar.jsx';
import ServiceSelector from '../components/booking/ServiceSelector.jsx';
import SlotPicker from '../components/booking/SlotPicker.jsx';
import BookingForm from '../components/booking/BookingForm.jsx';
import BookingSuccess from '../components/booking/BookingSuccess.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { getTodayDateString } from '../utils/formatters.js';
import { Phone, Mail, Clock, ArrowLeft, MapPin, Store, ExternalLink } from 'lucide-react';

export default function BookingPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { business, services, loading: businessLoading, error: businessError, refetch } = useBusiness(slug);

  const [branches, setBranches] = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [selectedSlot, setSelectedSlot] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [conflictError, setConflictError] = useState(null);
  const [submitError, setSubmitError] = useState(null);
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  // Hook de disponibilidad horaria dinámica
  const {
    slots,
    closedMessage,
    loading: slotsLoading,
    refreshSlots
  } = useAvailability(slug, selectedDate, selectedService?.id);

  // Resetear selección al cambiar de sucursal y cargar sedes vinculadas
  useEffect(() => {
    setSelectedService(null);
    setSelectedSlot(null);
    setConfirmedAppointment(null);
    if (!slug) return;
    getBusinessBranches(slug)
      .then((list) => setBranches(Array.isArray(list) ? list : []))
      .catch(() => setBranches([]));
  }, [slug]);

  // Seleccionar automáticamente el primer servicio al cargar
  useEffect(() => {
    if (services.length > 0 && !selectedService) {
      setSelectedService(services[0]);
    }
  }, [services, selectedService]);

  const handleSelectService = (service) => {
    setSelectedService(service);
    setSelectedSlot(null);
    setConflictError(null);
  };

  const handleDateChange = (newDate) => {
    setSelectedDate(newDate);
    setSelectedSlot(null);
    setConflictError(null);
  };

  const handleSelectSlot = (slot) => {
    setSelectedSlot(slot);
    setConflictError(null);
  };

  const handleBookingSubmit = async (bookingPayload) => {
    try {
      setIsSubmitting(true);
      setConflictError(null);
      setSubmitError(null);

      const created = await createAppointment(slug, bookingPayload);
      setConfirmedAppointment(created);
    } catch (err) {
      if (err.isConflict) {
        // Conflicto de concurrencia: el slot ya fue ocupado
        setConflictError(
          err.message || 'El horario seleccionado se acaba de ocupar. Por favor elige otro horario libre.'
        );
        setSelectedSlot(null);
        // Refrescar automáticamente la grilla de slots
        await refreshSlots();
      } else {
        setSubmitError(err.message || 'Error al procesar la reserva. Intenta nuevamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setConfirmedAppointment(null);
    setSelectedSlot(null);
    setConflictError(null);
    refreshSlots();
  };

  if (businessLoading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-4">
          <LoadingSpinner message="Cargando comercio y servicios disponibles..." />
        </main>
      </div>
    );
  }

  if (businessError || !business) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <ErrorMessage
            message={businessError || `Comercio '${slug}' no encontrado`}
            onRetry={refetch}
          />
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Volver a la selección de comercios</span>
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar businessSlug={slug} businessName={business.name} />

      <main className="flex-1 max-w-4xl mx-auto px-4 py-6 sm:py-10 w-full space-y-8">
        {/* Si ya se confirmó la reserva, mostrar pantalla de éxito y ticket */}
        {confirmedAppointment ? (
          <BookingSuccess appointment={confirmedAppointment} onReset={handleReset} />
        ) : (
          <>
            {/* Cabecera del Comercio */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  {business.brandName && business.brandName !== business.name && (
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-0.5">
                      {business.brandName}
                    </span>
                  )}
                  <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {business.name}
                  </h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Reserva tu turno de forma rápida y segura en nuestra agenda oficial.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  {branches.length > 1 && (
                    <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5">
                      <Store className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <select
                        aria-label="Seleccionar sucursal"
                        value={slug}
                        onChange={(e) => {
                          if (e.target.value && e.target.value !== slug) {
                            navigate(`/b/${e.target.value}`);
                          }
                        }}
                        className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
                      >
                        {branches.map((b) => (
                          <option key={b.slug} value={b.slug} className="bg-slate-900 text-white">
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <Link
                    to={`/admin/${slug}`}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors"
                  >
                    Acceso Recepción
                  </Link>
                </div>
              </div>

              {/* Info complementaria */}
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-slate-400 border-t border-slate-800/80">
                {business.address && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(business.address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-slate-300 hover:text-amber-300 transition-colors"
                    title="Abrir ubicación en Google Maps"
                  >
                    <MapPin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="underline decoration-slate-700 underline-offset-2">{business.address}</span>
                    <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
                  </a>
                )}
                {business.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>{business.phone}</span>
                  </span>
                )}
                {business.email && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span>{business.email}</span>
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span>Intervalo: cada {business.slotIntervalMinutes} min</span>
                </span>
              </div>
            </div>

            {/* Error general de envío */}
            {submitError && <ErrorMessage message={submitError} />}

            {/* Paso 1: Servicios */}
            <ServiceSelector
              services={services}
              selectedServiceId={selectedService?.id}
              onSelectService={handleSelectService}
            />

            {/* Paso 2 y 3: Selector de Fecha y Grilla de Slots */}
            {selectedService && (
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
                <SlotPicker
                  selectedDate={selectedDate}
                  onDateChange={handleDateChange}
                  slots={slots}
                  selectedSlot={selectedSlot}
                  onSelectSlot={handleSelectSlot}
                  loading={slotsLoading}
                  closedMessage={closedMessage}
                />
              </div>
            )}

            {/* Paso 4: Formulario de Reserva */}
            {selectedService && selectedSlot && (
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <BookingForm
                  service={selectedService}
                  selectedDate={selectedDate}
                  selectedSlot={selectedSlot}
                  conflictError={conflictError}
                  onSubmit={handleBookingSubmit}
                  isSubmitting={isSubmitting}
                />
              </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        <p>TurnoFlow • Reservas atómicas y fila virtual en vivo</p>
      </footer>
    </div>
  );
}
