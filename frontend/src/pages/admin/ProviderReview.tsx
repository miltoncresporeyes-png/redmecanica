
import React, { useEffect, useState } from 'react';
import api from '../../lib/http';
import { 
  UserCheck, 
  Search, 
  ExternalLink, 
  FileText, 
  AlertCircle, 
  CheckCircle2, 
  XCircle,
  Clock,
  ChevronRight,
  RefreshCw,
  X,
  Filter,
  MoreVertical,
  PauseCircle,
  PlayCircle,
  Trash2,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Provider {
  id: string;
  type: string;
  status: string;
  reviewedAt?: string | null;
  rejectionReason?: string | null;
  idDocumentUrl?: string | null;
  backgroundCheckUrl?: string | null;
  businessName?: string | null;
  bio?: string | null;
  specialties?: string | null;
  rut: string;
  commune?: string;
  region?: string;
  rating: number;
  trustScore: number;
  completedJobs: number;
  user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
  };
  subscription?: {
    plan: string;
    status: string;
    endDate: string;
  };
  _count?: {
    jobs: number;
  };
  createdAt: string;
  submittedAt?: string;
}

// Los documentos se guardan como data URL; los navegadores bloquean abrirlas directo, se convierten a blob.
const openDocument = async (url: string) => {
  try {
    if (url.startsWith('data:')) {
      const blob = await (await fetch(url)).blob();
      window.open(URL.createObjectURL(blob), '_blank', 'noopener');
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  } catch {
    alert('No se pudo abrir el documento');
  }
};

const ProviderReview: React.FC = () => {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [filters, setFilters] = useState({
    status: 'ALL',
    type: '',
    search: ''
  });
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0
  });

  const fetchProviders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', pagination.page.toString());
      params.append('limit', '15');
      
      if (filters.status !== 'ALL') params.append('status', filters.status);
      if (filters.type) params.append('type', filters.type);
      if (filters.search) params.append('search', filters.search);

      const response = await api.get(`/admin/providers?${params.toString()}`);
      setProviders(response.data.providers);
      setPagination({
        page: response.data.page,
        totalPages: response.data.totalPages,
        total: response.data.total
      });
    } catch (error) {
      console.error("Error fetching providers", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, [pagination.page, filters.status, filters.type]);

  const handleAction = async (id: string, action: 'approve' | 'reject' | 'suspend' | 'reactivate', reason?: string) => {
    setIsProcessing(true);
    try {
      const endpoint = `/admin/providers/${id}/${action}`;

      await api.post(endpoint, { reason });
      setSelectedProvider(null);
      fetchProviders();
    } catch (error) {
      alert((error as any)?.response?.data?.error || "Error al procesar la solicitud");
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      ACTIVE: 'bg-sky-50 text-sky-700 border-sky-200',
      PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
      UNDER_REVIEW: 'bg-blue-50 text-blue-700 border-blue-200',
      SUSPENDED: 'bg-red-50 text-red-700 border-red-200',
      PAUSED: 'bg-slate-100 text-slate-700 border-slate-200',
      APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      REJECTED: 'bg-gray-50 text-gray-700 border-gray-200',
    };
    
    const labels: Record<string, string> = {
      ACTIVE: 'Publicado',
      PENDING: 'Pendiente',
      UNDER_REVIEW: 'En Revisión',
      SUSPENDED: 'Suspendido',
      PAUSED: 'Pausado por el prestador',
      APPROVED: 'Verificado',
      REJECTED: 'Rechazado',
    };

    return (
      <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full border ${styles[status] || styles.PENDING}`}>
        {labels[status] || status}
      </span>
    );
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      MECHANIC: 'Mecánico',
      WORKSHOP: 'Taller',
      TOWING: 'Grúa',
      INSURANCE: 'Seguro'
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-4 pb-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Gestión de Prestadores</h1>
          <p className="text-xs text-slate-500 mt-0.5">Administra y verifica todos los prestadores de servicio.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={fetchProviders}
            className="p-2 bg-white border border-slate-200 rounded-control text-slate-600 hover:bg-slate-50 transition-all shadow-2xs"
            title="Actualizar lista"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
          <div className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-control text-[11px] font-bold uppercase tracking-wider border border-blue-100/80">
             {pagination.total} Prestadores
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white p-3 rounded-card border border-slate-200/80 shadow-2xs">
        <div className="flex flex-wrap gap-2.5 items-center">
          <div className="flex items-center gap-1.5 text-slate-600">
            <Filter size={14} className="text-slate-400" />
            <span className="text-xs font-semibold">Filtros:</span>
          </div>
          
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="px-2.5 py-1.5 border border-slate-200 rounded-control text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white font-medium"
          >
            <option value="ALL">Todos los estados</option>
            <option value="ACTIVE">Publicados (sin verificar)</option>
            <option value="APPROVED">Verificados</option>
            <option value="PENDING">Pendientes</option>
            <option value="UNDER_REVIEW">En Revisión</option>
            <option value="SUSPENDED">Suspendidos</option>
            <option value="PAUSED">Pausados</option>
          </select>

          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            className="px-2.5 py-1.5 border border-slate-200 rounded-control text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden bg-white font-medium"
          >
            <option value="">Todos los tipos</option>
            <option value="MECHANIC">Mecánico</option>
            <option value="WORKSHOP">Taller</option>
            <option value="TOWING">Grúa</option>
            <option value="INSURANCE">Seguro</option>
          </select>

          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, email, RUT o comuna..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-control text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden placeholder-slate-400 font-medium"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-card shadow-2xs border border-slate-200/80 overflow-hidden">
        {providers.length === 0 && !loading ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-3">
               <UserCheck size={24} />
            </div>
            <h3 className="text-base font-bold text-slate-900">No se encontraron Prestadores</h3>
            <p className="text-xs text-slate-500 mt-1">Intenta ajustar los filtros de búsqueda.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100">
                  <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Proveedor</th>
                  <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tipo</th>
                  <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ubicación</th>
                  <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Estado</th>
                  <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Rendimiento</th>
                  <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Suscripción</th>
                  <th className="px-4 py-2.5 text-right text-[10px] font-bold text-slate-400 uppercase tracking-wider">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {providers.map((p, index) => (
                  <motion.tr 
                    key={p.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.02 }}
                    className="hover:bg-slate-50/60 transition-colors"
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-control bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-2xs shrink-0">
                          {p.user.name?.charAt(0) || '?'}
                        </div>
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-xs font-bold text-slate-900 leading-tight truncate">{p.user.name}</p>
                          <p className="text-[11px] text-slate-400 font-medium truncate">{p.user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="text-[10px] font-semibold uppercase text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md tracking-wider border border-slate-200/60">
                        {getTypeLabel(p.type)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      {p.commune || 'N/A'}, {p.region || ''}
                    </td>
                    <td className="px-4 py-2.5">
                      {getStatusBadge(p.status)}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2 text-xs">
                        <div>
                          <span className="font-bold text-slate-900">{p.completedJobs || p._count?.jobs || 0}</span>
                          <span className="text-slate-400 text-[11px] ml-1">jobs</span>
                        </div>
                        {p.rating > 0 && (
                          <div className="flex items-center gap-0.5">
                            <span className="text-amber-500 text-[11px]">★</span>
                            <span className="font-bold text-slate-800 text-[11px]">{p.rating.toFixed(1)}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      {p.subscription ? (
                        <div className="text-xs">
                          <span className={`font-semibold ${p.subscription.plan === 'PROFESSIONAL' ? 'text-purple-600' : p.subscription.plan === 'YEARLY' ? 'text-blue-600' : 'text-slate-600'}`}>
                            {p.subscription.plan === 'PROFESSIONAL' ? 'Pro' : p.subscription.plan === 'YEARLY' ? 'Anual' : 'Mensual'}
                          </span>
                          <span className="text-slate-400 text-[11px] ml-1">• {p.subscription.status}</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Sin plan</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => setSelectedProvider(p)}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-control transition-colors"
                          title="Ver detalles"
                        >
                          <Eye size={15} />
                        </button>
                        {(p.status === 'ACTIVE' || p.status === 'APPROVED') && (
                          <button 
                            onClick={() => handleAction(p.id, 'suspend')}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-control transition-colors"
                            title="Suspender"
                          >
                            <PauseCircle size={15} />
                          </button>
                        )}
                        {p.status === 'SUSPENDED' && (
                          <button 
                            onClick={() => handleAction(p.id, 'reactivate')}
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-control transition-colors"
                            title="Reactivar"
                          >
                            <PlayCircle size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Paginación */}
        {pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <p className="text-sm text-gray-500">
              Página {pagination.page} de {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                disabled={pagination.page === 1}
                className="px-3 py-1 border border-gray-200 rounded-control text-sm disabled:opacity-50"
              >
                Anterior
              </button>
              <button
                onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                disabled={pagination.page === pagination.totalPages}
                className="px-3 py-1 border border-gray-200 rounded-control text-sm disabled:opacity-50"
              >
                Siguiente
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Detalle */}
      <AnimatePresence>
        {selectedProvider && (
          <div className="fixed inset-0 bg-[#0F172A]/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-[40px] shadow-2xl max-w-2xl w-full overflow-hidden"
            >
              <div className="p-8">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-card flex items-center justify-center text-white text-xl font-black shadow-lg">
                      {selectedProvider.user.name?.charAt(0)}
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-gray-900">{selectedProvider.user.name}</h2>
                      <p className="text-gray-500 text-sm">{selectedProvider.user.email}</p>
                    </div>
                  </div>
                  <button onClick={() => setSelectedProvider(null)} className="p-2 hover:bg-gray-100 rounded-control">
                    <X size={20} className="text-gray-400" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-gray-50 p-4 rounded-card">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">RUT</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">{selectedProvider.rut || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-card">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Teléfono</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">{selectedProvider.user.phone || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-card">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Ubicación</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">{selectedProvider.commune || 'N/A'}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-card">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Jobs Completados</p>
                    <p className="text-lg font-bold text-gray-900 mt-1">{selectedProvider.completedJobs || 0}</p>
                  </div>
                </div>

                {/* Documentos para verificar: de esto depende la insignia "Verificado" */}
                <div className="mb-6">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Documentos de verificación</p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Cédula de identidad', url: selectedProvider.idDocumentUrl },
                      { label: 'Certificado de antecedentes', url: selectedProvider.backgroundCheckUrl },
                    ].map((d) => (
                      <div key={d.label} className="border border-gray-200 rounded-control p-3 flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-gray-700">{d.label}</span>
                        {d.url ? (
                          <button type="button" onClick={() => openDocument(d.url!)} className="text-sm font-bold text-blue-600 hover:underline">Ver</button>
                        ) : (
                          <span className="text-xs text-gray-400">No subido</span>
                        )}
                      </div>
                    ))}
                  </div>
                  {selectedProvider.rejectionReason && (
                    <p className="mt-3 text-sm text-red-700 bg-red-50 border border-red-100 rounded-control p-3">
                      <strong>Motivo del rechazo:</strong> {selectedProvider.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex gap-3 pt-4 border-t border-gray-100">
                  {(selectedProvider.status === 'PENDING' || selectedProvider.status === 'UNDER_REVIEW' || (selectedProvider.status === 'ACTIVE' && !selectedProvider.reviewedAt)) && (
                    <>
                      <button 
                        disabled={isProcessing}
                        onClick={() => {
                          const reason = window.prompt('Motivo del rechazo (el prestador podrá verlo):');
                          if (reason && reason.trim()) handleAction(selectedProvider.id, 'reject', reason.trim());
                        }}
                        className="flex-1 py-3 bg-red-50 text-red-600 rounded-control font-bold text-sm hover:bg-red-100 transition-all flex items-center justify-center gap-2"
                      >
                        <XCircle size={16} />
                        Rechazar
                      </button>
                      <button 
                        disabled={isProcessing}
                        onClick={() => handleAction(selectedProvider.id, 'approve')}
                        className="flex-[2] py-3 bg-blue-600 text-white rounded-control font-bold text-sm hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-200"
                      >
                        <CheckCircle2 size={16} />
                        {isProcessing ? 'Procesando...' : 'Aprobar y verificar'}
                      </button>
                    </>
                  )}
                  {(selectedProvider.status === 'ACTIVE' || selectedProvider.status === 'APPROVED') && (
                    <button 
                      disabled={isProcessing}
                      onClick={() => handleAction(selectedProvider.id, 'suspend', 'Suspendido por administrador')}
                      className="flex-1 py-3 bg-amber-50 text-amber-600 rounded-control font-bold text-sm hover:bg-amber-100 transition-all flex items-center justify-center gap-2"
                    >
                      <PauseCircle size={16} />
                      Suspender Proveedor
                    </button>
                  )}
                  {selectedProvider.status === 'SUSPENDED' && (
                    <button 
                      disabled={isProcessing}
                      onClick={() => handleAction(selectedProvider.id, 'reactivate')}
                      className="flex-1 py-3 bg-emerald-50 text-emerald-600 rounded-control font-bold text-sm hover:bg-emerald-100 transition-all flex items-center justify-center gap-2"
                    >
                      <PlayCircle size={16} />
                      Reactivar Proveedor
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProviderReview;
