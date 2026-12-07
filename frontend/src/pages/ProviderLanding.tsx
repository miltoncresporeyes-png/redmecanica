import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { Wrench, CheckCircle2, MapPin, ShieldCheck, ArrowRight, MessageCircle, AlertCircle } from 'lucide-react';
import SEO from '../components/SEO';
import ChilePhoneInput from '../components/common/ChilePhoneInput';
import { MARKETPLACE_CATEGORIES } from '../data/marketplace';
import { COMUNAS_POR_REGION } from '../data/autocompleteData';
import { validarWhatsAppChile } from '../utils/phoneValidator';
import { trackEvent } from '../lib/analytics';

const ALL_COMUNAS: string[] = Array.from(new Set(Object.values(COMUNAS_POR_REGION).flat())).sort((a, b) =>
  a.localeCompare(b, 'es')
);

const ProviderLanding: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    businessName: '',
    categorySlug: '',
    commune: '',
    phone: '',
    email: '',
    services: '',
  });
  const [communeFocus, setCommuneFocus] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredComunas = useMemo(() => {
    const q = formData.commune.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!q) return ALL_COMUNAS.slice(0, 8);
    return ALL_COMUNAS.filter((c) =>
      c.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q)
    ).slice(0, 8);
  }, [formData.commune]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    trackEvent('provider_registration_started', { source: 'provider_landing' });
    setError(null);
    if (!formData.businessName.trim()) return setError('Ponle nombre a tu vitrina (tu taller, vulca, grúa…).');
    if (!formData.categorySlug) return setError('Elige tu categoría principal.');
    if (!formData.commune.trim()) return setError('Indica tu comuna base para aparecer en búsquedas.');
    
    const phoneCheck = validarWhatsAppChile(formData.phone);
    if (!phoneCheck.isValid) {
      return setError(phoneCheck.error || 'Agrega tu WhatsApp (+56 9...) para recibir contactos directos.');
    }

    // Guardar borrador real y pasar al onboarding con precarga
    localStorage.setItem('provider_draft', JSON.stringify({ ...formData, createdAt: new Date().toISOString() }));
    const params = new URLSearchParams({
      businessName: formData.businessName,
      category: formData.categorySlug,
      commune: formData.commune,
      phone: formData.phone,
      ...(formData.email ? { email: formData.email } : {}),
      ...(formData.services ? { services: formData.services } : {}),
    });
    navigate(`/onboarding?${params.toString()}`);
  };

  const selectedCategory = MARKETPLACE_CATEGORIES.find((c) => c.slug === formData.categorySlug);

  return (
    <>
      <SEO
        title="Publica tu negocio gratis | RedMecánica marketplace automotriz"
        description="Crea tu vitrina en 2 minutos: talleres, mecánicos, grúas, vulcanizaciones, eléctricos y más. Aparece cuando busquen en tu comuna y recibe contactos directos por WhatsApp. Sin comisión por contacto."
        keywords="publicar taller mecánico, registrar vulcanización, ofrecer servicios grúa, vitrina automotriz gratis Chile"
        canonicalUrl="https://redmecanica.cl/unete"
      />
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 -m-4 sm:-m-0 sm:rounded-card overflow-hidden">
        <header className="container mx-auto px-4 sm:px-6 py-6">
          <div className="flex justify-between items-center">
            <button onClick={() => navigate('/')} className="flex items-center gap-2.5 text-left group" aria-label="Volver al inicio">
              <span className="w-9 h-9 inline-flex items-center justify-center rounded-control bg-primary text-white shadow-sm shrink-0 group-hover:scale-105 transition-transform" aria-hidden="true">
                <Wrench className="w-5 h-5 text-white" />
              </span>
              <span className="text-xl font-heading font-extrabold text-white tracking-tight">
                Red<span className="text-blue-400">Mecánica</span>
              </span>
            </button>
            <button onClick={() => navigate('/search')} className="text-blue-200 hover:text-white text-sm font-semibold transition-colors flex items-center gap-1.5 touch-target">
              <span>Ver directorio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="container mx-auto px-4 sm:px-6 pb-12">
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-12 items-start max-w-6xl mx-auto">
            {/* Propuesta */}
            <div className="text-white pt-2 sm:pt-4">
              <div className="inline-flex items-center gap-2 bg-emerald-400/15 text-emerald-300 border border-emerald-300/20 px-3.5 py-1 rounded-full font-bold text-xs mb-5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>VITRINA GRATUITA · PUBLICA EN 2 MINUTOS</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-extrabold mb-4 leading-tight tracking-tight">
                Aparece cuando busquen{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-200 to-amber-400">
                  en tu comuna
                </span>
              </h1>
              <p className="text-blue-100/90 mb-6 max-w-lg text-sm sm:text-base leading-relaxed">
                Los conductores buscan gratis por comuna y categoría. Tú promocionas tus servicios
                y recibes el contacto <strong className="text-white font-semibold">directo por WhatsApp</strong>, sin intermediarios ni comisiones.
              </p>

              <div className="space-y-3 mb-6">
                {[
                  { n: '1', t: 'Crea tu vitrina', d: 'Nombre, categoría, comuna, WhatsApp y servicios en solo 2 minutos.' },
                  { n: '2', t: 'Aparece en el directorio', d: 'Te ordenamos primero en tu comuna cuando busquen tu categoría.' },
                  { n: '3', t: 'Recibe contactos directos', d: 'El conductor te escribe por WhatsApp o te llama. Cierras el trato directo.' },
                ].map((s) => (
                  <div key={s.n} className="flex gap-3.5 bg-white/[0.07] border border-white/10 rounded-card p-4 items-start backdrop-blur-sm">
                    <div className="w-7 h-7 shrink-0 bg-accent text-accent-foreground font-heading font-black rounded-full flex items-center justify-center text-xs shadow-sm mt-0.5">
                      {s.n}
                    </div>
                    <div>
                      <p className="font-heading font-bold text-sm text-white mb-0.5">{s.t}</p>
                      <p className="text-blue-100/75 text-xs sm:text-sm leading-relaxed">{s.d}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-white/[0.05] border border-white/10 rounded-card p-4 text-xs sm:text-sm text-blue-100/80 leading-relaxed">
                <strong className="text-white font-semibold">Modelo transparente:</strong> publicar y recibir clientes es 100% gratuito.
                Si deseas maximizar tu alcance frente a la competencia, puedes activar planes de posicionamiento opcionales. Nunca cobramos por contacto.
              </div>
            </div>

            {/* Form borrador */}
            <div className="bg-white rounded-card shadow-2xl p-6 sm:p-8 border border-slate-100">
              <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-slate-900 tracking-tight">Crea tu borrador de vitrina</h2>
              <p className="text-sm text-slate-500 mb-6 mt-1">Te tomará solo 2 minutos. Luego puedes completar tu perfil.</p>

              {error && (
                <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium rounded-control p-3.5 mb-5 flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">Nombre de tu negocio *</label>
                  <input
                    name="businessName"
                    value={formData.businessName}
                    onChange={handleChange}
                    placeholder="Ej: Vulca El Rayo, Taller Martínez, Grúas Sur"
                    className="input-market"
                  />
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">Categoría principal *</label>
                  <div className="grid grid-cols-2 gap-2">
                    {MARKETPLACE_CATEGORIES.map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => setFormData((p) => ({ ...p, categorySlug: cat.slug }))}
                        className={`text-left px-3 py-2.5 rounded-control border text-xs sm:text-sm font-semibold transition-all min-h-[44px] flex items-center gap-2 ${
                          formData.categorySlug === cat.slug
                            ? 'border-primary bg-blue-50 text-primary shadow-xs ring-1 ring-primary/20'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                        }`}
                      >
                        <span className="text-base shrink-0">{cat.icon}</span>
                        <span className="truncate">{cat.label}</span>
                      </button>
                    ))}
                  </div>
                  {selectedCategory && (
                    <p className="text-xs text-primary font-medium mt-1.5 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                      <span>{selectedCategory.shortDesc}</span>
                    </p>
                  )}
                </div>

                <div className="relative">
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">Comuna base *</label>
                  <input
                    name="commune"
                    value={formData.commune}
                    onChange={handleChange}
                    onFocus={() => setCommuneFocus(true)}
                    onBlur={() => setTimeout(() => setCommuneFocus(false), 150)}
                    placeholder="Ej: Maipú"
                    className="input-market"
                    autoComplete="off"
                  />
                  {communeFocus && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-control shadow-xl z-50 max-h-60 overflow-y-auto overscroll-contain divide-y divide-slate-100">
                      {filteredComunas.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onMouseDown={() => setFormData((p) => ({ ...p, commune: c }))}
                          className="w-full text-left px-4 py-2.5 hover:bg-blue-50 text-sm font-medium text-slate-700 flex items-center gap-2 transition-colors"
                        >
                          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                          <span>{c}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-slate-500 mt-1">Aparecerás primero cuando busquen en {formData.commune || 'tu comuna'}.</p>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-xs sm:text-sm font-bold text-slate-700">WhatsApp *</label>
                      {formData.phone && (
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          validarWhatsAppChile(formData.phone).isValid
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {validarWhatsAppChile(formData.phone).isValid ? '✓ Válido' : '⚠ Incompleto'}
                        </span>
                      )}
                    </div>
                    <ChilePhoneInput
                      value={formData.phone}
                      onChange={(full) => setFormData((prev) => ({ ...prev, phone: full }))}
                      required
                      hasError={Boolean(formData.phone && !validarWhatsAppChile(formData.phone).isValid)}
                    />
                    {formData.phone && !validarWhatsAppChile(formData.phone).isValid && (
                      <p className="text-xs text-rose-600 mt-1 font-medium">
                        {validarWhatsAppChile(formData.phone).error}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">Email</label>
                    <input
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="tu@negocio.cl"
                      className="input-market"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs sm:text-sm font-bold text-slate-700 mb-1.5">¿Qué servicios promocionas?</label>
                  <textarea
                    name="services"
                    value={formData.services}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Ej: frenos, scanner, tren delantero, mantenciones por kilometraje…"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-control focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none text-sm text-slate-800 placeholder-slate-400"
                  />
                </div>

                <button
                  type="submit"
                  className="btn-cta w-full !py-3.5 !text-base shadow-md font-heading"
                >
                  Continuar a completar perfil
                  <ArrowRight className="w-5 h-5 ml-1" />
                </button>
                <p className="text-[11px] text-center text-slate-400">
                  Al continuar aceptas nuestros términos y la verificación de identidad. No se requiere tarjeta de crédito.
                </p>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-100 text-center">
                <a href="https://wa.me/56983414730" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-emerald-600 hover:text-emerald-700">
                  <MessageCircle className="w-4 h-4" />
                  <span>¿Tienes dudas? Escríbenos por WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </main>

        <footer className="container mx-auto px-4 py-8 text-center text-white/50 text-xs border-t border-white/10">
          © 2026 RedMecánica · Marketplace automotriz de Chile · contacto@redmecanica.cl
        </footer>
      </div>
    </>
  );
};

export default ProviderLanding;
