import { useState, useEffect } from 'react';
import { updateBusinessProfile } from '../../services/api.js';
import { Building2, Phone, Mail, MapPin, Network, Save, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';

export default function AdminBusinessProfile({ slug, pin, business, onBusinessUpdated }) {
  const [formData, setFormData] = useState({
    name: '',
    brandName: '',
    phone: '',
    email: '',
    address: '',
    groupKey: ''
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }

  useEffect(() => {
    if (business) {
      setFormData({
        name: business.name || '',
        brandName: business.brandName || '',
        phone: business.phone || '',
        email: business.email || '',
        address: business.address || '',
        groupKey: business.groupKey || ''
      });
    }
  }, [business]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (feedback) setFeedback(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setFeedback(null);

      const payload = {
        name: formData.name.trim(),
        brandName: formData.brandName.trim() || null,
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
        address: formData.address.trim() || null,
        groupKey: formData.groupKey.trim() || null
      };

      const result = await updateBusinessProfile(slug, payload, pin);
      setFeedback({
        type: 'success',
        message: 'Datos de la empresa guardados exitosamente.'
      });

      if (onBusinessUpdated) {
        onBusinessUpdated(result.business);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Error al guardar los datos de la empresa.'
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-400" />
            <span>Datos de la Empresa</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Configura información de contacto, ubicación física y vinculación entre sucursales de tu marca.
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm font-medium flex items-center gap-2.5 animate-fade-in ${
            feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Nombre de Sede */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-400" />
              Nombre de Sede
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Ej. Barbería El Bigote - Centro"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Nombre de Marca */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-amber-400" />
              Nombre de Marca (Opcional)
            </label>
            <input
              type="text"
              value={formData.brandName}
              onChange={(e) => handleChange('brandName', e.target.value)}
              placeholder="Ej. Barbería El Bigote"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Teléfono */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-blue-400" />
              Teléfono de Contacto
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="Ej. +54 11 4455-6677"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Correo Electrónico */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-blue-400" />
              Correo Electrónico
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="Ej. contacto@elbigote.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Dirección Física */}
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-400" />
              Dirección Física del Local
            </label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => handleChange('address', e.target.value)}
              placeholder="Ej. Av. Corrientes 1234, Centro, CABA"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm focus:outline-none focus:border-blue-500 transition-colors"
            />
            <p className="text-[11px] text-slate-400">
              Esta dirección se mostrará a tus clientes en la página de reservas y en el ticket de atención.
            </p>
          </div>

          {/* Grupo o Marca de Sucursales (groupKey) */}
          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Network className="w-3.5 h-3.5 text-amber-400" />
              Clave de Grupo de Sucursales (groupKey)
            </label>
            <input
              type="text"
              value={formData.groupKey}
              onChange={(e) => handleChange('groupKey', e.target.value)}
              placeholder="Ej. barberia-el-bigote"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs sm:text-sm font-mono focus:outline-none focus:border-amber-400 transition-colors"
            />
            <p className="text-[11px] text-slate-400">
              Todos los locales que compartan la misma clave se agruparán automáticamente en el selector de sucursales del panel de administración.
            </p>
          </div>
        </div>

        {/* Botón de Guardado */}
        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="py-2.5 px-5 rounded-xl text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white shadow-md shadow-blue-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Guardar cambios</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
