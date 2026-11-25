import { useState } from 'react';
import { User, Phone, Mail, AlertTriangle, ArrowRight, Loader2 } from 'lucide-react';
import { formatCurrency, formatDuration } from '../../utils/formatters.js';

export default function BookingForm({
  service,
  selectedDate,
  selectedSlot,
  conflictError,
  onSubmit,
  isSubmitting
}) {
  const [formData, setFormData] = useState({
    clientName: '',
    clientPhone: '',
    clientEmail: ''
  });
  const [validationErrors, setValidationErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = {};

    if (!formData.clientName.trim() || formData.clientName.trim().length < 2) {
      errors.clientName = 'Ingresa tu nombre y apellido (mínimo 2 letras)';
    }

    if (!formData.clientPhone.trim() || formData.clientPhone.trim().length < 5) {
      errors.clientPhone = 'Ingresa un número de contacto válido (mínimo 5 números)';
    }

    if (formData.clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.clientEmail)) {
      errors.clientEmail = 'El correo electrónico no tiene un formato válido';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    onSubmit({
      serviceId: service.id,
      clientName: formData.clientName.trim(),
      clientPhone: formData.clientPhone.trim(),
      clientEmail: formData.clientEmail.trim() || undefined,
      startTime: `${selectedDate} ${selectedSlot.time}`
    });
  };

  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-slate-200">
        4. Datos de quien asistirá
      </h2>

      {/* Resumen del turno seleccionado */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-sm space-y-2">
        <div className="flex items-center justify-between text-slate-300">
          <span className="text-slate-400 font-medium">Servicio:</span>
          <span className="font-semibold text-white">{service.name}</span>
        </div>
        <div className="flex items-center justify-between text-slate-300">
          <span className="text-slate-400 font-medium">Fecha y Hora:</span>
          <span className="font-semibold text-blue-400">
            {selectedDate} a las {selectedSlot.time} hs
          </span>
        </div>
        <div className="flex items-center justify-between text-slate-300">
          <span className="text-slate-400 font-medium">Duración y Precio:</span>
          <span>
            {formatDuration(service.durationMinutes)} —{' '}
            <strong className="text-amber-300">{formatCurrency(service.price)}</strong>
          </span>
        </div>
      </div>

      {/* Aviso de Conflicto 409 */}
      {conflictError && (
        <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-sm flex items-start gap-3 animate-fade-in">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-300">¡Horario recién ocupado!</p>
            <p className="mt-0.5 text-amber-200/90">
              {conflictError} Se ha actualizado la disponibilidad horaria; por favor elige otro horario libre arriba.
            </p>
          </div>
        </div>
      )}

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="clientName" className="block text-xs font-semibold text-slate-300 mb-1">
            Nombre completo *
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              id="clientName"
              name="clientName"
              type="text"
              required
              placeholder="Ej. Martín Palermo"
              value={formData.clientName}
              onChange={handleChange}
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border text-slate-100 placeholder:text-slate-500 text-sm focus:outline-none focus:ring-1 ${
                validationErrors.clientName
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                  : 'border-slate-800 focus:border-blue-500 focus:ring-blue-500'
              }`}
            />
          </div>
          {validationErrors.clientName && (
            <p className="text-xs text-rose-400 mt-1">{validationErrors.clientName}</p>
          )}
        </div>

        <div>
          <label htmlFor="clientPhone" className="block text-xs font-semibold text-slate-300 mb-1">
            Teléfono WhatsApp *
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              id="clientPhone"
              name="clientPhone"
              type="tel"
              required
              placeholder="Ej. +54 11 9876 5432"
              value={formData.clientPhone}
              onChange={handleChange}
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border text-slate-100 placeholder:text-slate-500 text-sm focus:outline-none focus:ring-1 ${
                validationErrors.clientPhone
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                  : 'border-slate-800 focus:border-blue-500 focus:ring-blue-500'
              }`}
            />
          </div>
          {validationErrors.clientPhone && (
            <p className="text-xs text-rose-400 mt-1">{validationErrors.clientPhone}</p>
          )}
        </div>

        <div>
          <label htmlFor="clientEmail" className="block text-xs font-semibold text-slate-300 mb-1">
            Correo electrónico <span className="text-slate-500 font-normal">(opcional)</span>
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              id="clientEmail"
              name="clientEmail"
              type="email"
              placeholder="ejemplo@correo.com"
              value={formData.clientEmail}
              onChange={handleChange}
              className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border text-slate-100 placeholder:text-slate-500 text-sm focus:outline-none focus:ring-1 ${
                validationErrors.clientEmail
                  ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
                  : 'border-slate-800 focus:border-blue-500 focus:ring-blue-500'
              }`}
            />
          </div>
          {validationErrors.clientEmail && (
            <p className="text-xs text-rose-400 mt-1">{validationErrors.clientEmail}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full mt-4 py-3 px-4 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Confirmando reserva segura...</span>
            </>
          ) : (
            <>
              <span>Confirmar Turno</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}
