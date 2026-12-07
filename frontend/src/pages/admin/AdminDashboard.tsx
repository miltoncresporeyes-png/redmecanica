import React, { useEffect, useState } from 'react';
import api from '../../lib/http';
import { 
  TrendingUp, 
  Users, 
  MapPin, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  ChevronRight,
  Download,
  ShieldCheck,
  RefreshCw
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { downloadCsv } from '../../lib/csv';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { motion } from 'framer-motion';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const COLORS = ['#2563EB', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4'];

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    try {
      const response = await api.get('/admin/stats');
      setStats(response.data);
    } catch (error) {
      console.error("Error loading stats", error);
    } finally {
      setLoading(false);
      if (isManualRefresh) setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-3">
        <div className="w-10 h-10 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Cargando métricas del sistema...</p>
      </div>
    );
  }

  const jobDistribution = stats?.jobsByStatus?.map((s: any) => ({
    name: s.status,
    value: s._count?._all || s._count || 0
  })) || [];

  const topCommunes = stats?.topCommunes?.map((c: any) => ({
    name: c.commune,
    count: c._count?._all || c._count || 0
  })) || [];

  const exportReport = () => {
    const sm = stats?.summary || {};
    const rows: { seccion: string; metrica: string; valor: string | number }[] = [
      { seccion: 'Resumen', metrica: 'Prestadores totales', valor: sm.totalProviders ?? 0 },
      { seccion: 'Resumen', metrica: 'Prestadores visibles en el directorio', valor: sm.visibleProviders ?? 0 },
      { seccion: 'Resumen', metrica: 'Prestadores verificados', valor: sm.verifiedProviders ?? 0 },
      { seccion: 'Resumen', metrica: 'Prestadores por revisar', valor: sm.pendingProviders ?? 0 },
      { seccion: 'Resumen', metrica: 'Servicios activos', valor: sm.activeJobsCount ?? 0 },
      { seccion: 'Resumen', metrica: 'Servicios totales', valor: sm.totalJobs ?? 0 },
      { seccion: 'Resumen', metrica: 'Conversión a servicio (%)', valor: sm.conversionRate ?? 0 },
      { seccion: 'Resumen', metrica: 'Satisfacción promedio', valor: sm.avgRating ? Number(sm.avgRating).toFixed(2) : 'sin datos' },
      { seccion: 'Resumen', metrica: 'Servicios calificados', valor: sm.ratedJobs ?? 0 },
      { seccion: 'Resumen', metrica: 'Ingresos cobrados (CLP)', valor: sm.totalRevenue ?? 0 },
      { seccion: 'Resumen', metrica: 'Cancelaciones (total)', valor: stats?.issues?.cancellations ?? 0 },
      { seccion: 'Resumen', metrica: 'Cancelaciones (últimas 24 h)', valor: stats?.issues?.cancellations24h ?? 0 },
      ...jobDistribution.map((j: any) => ({ seccion: 'Servicios por estado', metrica: j.name, valor: j.value })),
      ...topCommunes.map((c: any) => ({ seccion: 'Comunas con más prestadores', metrica: c.name, valor: c.count })),
    ];
    downloadCsv(`reporte-${new Date().toISOString().slice(0, 10)}`, rows, [
      { header: 'Sección', value: (r) => r.seccion },
      { header: 'Métrica', value: (r) => r.metrica },
      { header: 'Valor', value: (r) => r.valor },
    ]);
  };

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* Top Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-card border border-slate-200/80 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Centro de Control</h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              En vivo
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">Supervisión operativa de vitrinas, cotizaciones y servicios activos.</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button 
            onClick={() => fetchStats(true)} 
            disabled={refreshing}
            className="btn-ghost !min-h-[38px] !py-1.5 !px-3 text-xs bg-white border border-slate-200 hover:bg-slate-50"
            title="Refrescar métricas"
          >
            <RefreshCw size={14} className={cn("text-slate-600", refreshing && "animate-spin")} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          <button onClick={exportReport} className="btn-primary !min-h-[38px] !py-1.5 !px-3.5 text-xs">
            <Download size={14} aria-hidden="true" />
            Exportar reporte CSV
          </button>
        </div>
      </div>

      {/* Action Triage Banner (Atención operativa prioritaria) */}
      {(Number(stats?.summary?.pendingProviders) > 0 || Number(stats?.issues?.cancellations24h) > 0) && (
        <div className="bg-amber-50/90 border border-amber-200/90 rounded-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-start gap-3">
            <span className="p-2 bg-amber-100 text-amber-900 rounded-control shrink-0 mt-0.5">
              <AlertCircle className="w-5 h-5 text-amber-700" />
            </span>
            <div>
              <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                Atención operativa requerida hoy
              </h4>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700 mt-1">
                {Number(stats?.summary?.pendingProviders) > 0 && (
                  <span className="font-semibold text-amber-950 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500 inline-block animate-pulse" />
                    {stats.summary.pendingProviders} prestador{stats.summary.pendingProviders === 1 ? '' : 'es'} con vitrina o documentos por verificar.
                  </span>
                )}
                {Number(stats?.issues?.cancellations24h) > 0 && (
                  <span className="font-semibold text-rose-800 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
                    {stats.issues.cancellations24h} cancelación{stats.issues.cancellations24h === 1 ? '' : 'es'} en las últimas 24 h.
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {Number(stats?.summary?.pendingProviders) > 0 && (
              <button
                onClick={() => navigate('/admin/providers')}
                className="btn-cta !min-h-[36px] !py-1.5 !px-3.5 text-xs font-semibold"
              >
                Revisar vitrinas
                <ChevronRight className="w-4 h-4 ml-1" />
              </button>
            )}
            {Number(stats?.issues?.cancellations24h) > 0 && (
              <button
                onClick={() => navigate('/admin/audit')}
                className="btn-ghost !min-h-[36px] !py-1.5 !px-3.5 text-xs bg-white border border-slate-200"
              >
                Ver auditoría
              </button>
            )}
          </div>
        </div>
      )}

      {/* KPI Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <KPICard
          title="Prestadores visibles"
          value={stats?.summary?.visibleProviders ?? 0}
          icon={Users}
          gradient="from-blue-600 to-indigo-600"
          subtitle={`${stats?.summary?.verifiedProviders ?? 0} verificados · ${stats?.summary?.pendingProviders ?? 0} por revisar`}
        />
        <KPICard
          title="Conversión a servicio"
          value={`${stats?.summary?.conversionRate ?? 0}%`}
          icon={TrendingUp}
          gradient="from-emerald-500 to-teal-600"
          subtitle="Solicitudes con cotización aceptada"
        />
        <KPICard
          title="Servicios activos"
          value={stats?.summary?.activeJobsCount ?? 0}
          icon={Clock}
          gradient="from-amber-500 to-orange-500"
          subtitle="Abiertos o en curso en la red"
        />
        <KPICard
          title="Satisfacción promedio"
          value={stats?.summary?.avgRating ? Number(stats.summary.avgRating).toFixed(1) : '—'}
          icon={CheckCircle2}
          gradient="from-purple-500 to-indigo-600"
          subtitle={stats?.summary?.ratedJobs ? `${stats.summary.ratedJobs} calificaciones reales` : 'Aún sin calificaciones'}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Job Status Distribution */}
        <div className="bg-white p-5 sm:p-6 rounded-card shadow-2xs border border-slate-200/80 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Distribución de Flujo</h3>
              <p className="text-xs text-slate-500">Estado de todos los servicios registrados.</p>
            </div>
            <span className="text-xs font-semibold text-slate-400">Total: {stats?.summary?.totalJobs ?? 0}</span>
          </div>
          
          <div className="h-[260px] w-full">
            {jobDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={jobDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={105}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {jobDistribution.map((_entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      borderRadius: '12px', 
                      border: '1px solid #E2E8F0', 
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                      fontSize: '12px',
                      fontWeight: 600
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Sin datos de servicios aún
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-4 border-t border-slate-100 mt-2">
            {jobDistribution.map((s: any, i: number) => (
              <div key={s.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-[11px] font-medium text-slate-500 truncate">{s.name}:</span>
                <span className="text-xs font-bold text-slate-800">{s.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Communes */}
        <div className="bg-white p-5 sm:p-6 rounded-card shadow-2xs border border-slate-200/80 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Cobertura por Comuna</h3>
              <p className="text-xs text-slate-500">Comunas con mayor concentración de prestadores.</p>
            </div>
            <MapPin size={20} className="text-blue-500" />
          </div>

          <div className="h-[260px] w-full">
            {topCommunes.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCommunes} layout="vertical" margin={{ left: -10, right: 10, top: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    axisLine={false} 
                    tickLine={false} 
                    width={110}
                    tick={{ fontSize: 11, fontWeight: 600, fill: '#475569' }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#F8FAFC' }}
                    contentStyle={{ 
                      borderRadius: '12px', 
                      border: '1px solid #E2E8F0', 
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                      fontSize: '12px'
                    }}
                  />
                  <Bar 
                    dataKey="count" 
                    radius={[0, 8, 8, 0]} 
                    barSize={16}
                  >
                     {topCommunes.map((_entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill="#2563EB" opacity={Math.max(0.4, 1 - (index * 0.12))} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Sin datos de comunas aún
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Comunas cubiertas: {topCommunes.length}</span>
            <button 
              onClick={() => navigate('/admin/providers')} 
              className="text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
            >
              Ver prestadores
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Audit Quick Callout */}
      <div className="bg-slate-900 p-6 sm:p-7 rounded-card text-white border border-slate-800 shadow-sm relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-12 h-12 bg-blue-500/15 rounded-control flex items-center justify-center text-blue-400 border border-blue-500/20 shrink-0">
            <ShieldCheck size={26} />
          </div>
          <div>
            <h4 className="text-base sm:text-lg font-bold tracking-tight">Registro de Auditoría y Trazabilidad</h4>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5 max-w-xl">
              Cada cambio de estado, alta de prestador, cotización y cancelación queda guardada de forma inmutable en PostgreSQL.
            </p>
          </div>
        </div>

        <button 
          onClick={() => navigate('/admin/audit')} 
          className="w-full md:w-auto px-5 py-2.5 bg-white text-slate-900 rounded-control font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-slate-100 active:scale-98 transition-all shrink-0 shadow-xs"
        >
          Explorar auditoría
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

const KPICard: React.FC<{
  title: string;
  value: string | number;
  icon: any;
  gradient: string;
  subtitle: string;
}> = ({ title, value, icon: Icon, gradient, subtitle }) => (
  <div className="bg-white p-5 rounded-card border border-slate-200/80 shadow-2xs flex flex-col justify-between group hover:border-slate-300 transition-all">
    <div className="flex items-center justify-between">
      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</span>
      <div className={cn("w-10 h-10 rounded-control bg-gradient-to-br flex items-center justify-center text-white shadow-xs", gradient)}>
        <Icon size={20} />
      </div>
    </div>
    <div className="mt-4">
      <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{value}</h3>
      <p className="text-xs text-slate-500 mt-1.5 font-medium">{subtitle}</p>
    </div>
  </div>
);

export default AdminDashboard;
