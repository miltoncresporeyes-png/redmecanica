
import React, { useEffect, useState } from 'react';
import api from '../../lib/http';
import { 
  Activity, 
  Database, 
  Server, 
  Cpu, 
  HardDrive,
  CheckCircle2,
  XCircle,
  RefreshCw,
  History
} from 'lucide-react';
import { motion } from 'framer-motion';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

const Monitoring: React.FC = () => {
  const [health, setHealth] = useState<any>(null);
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [uptimeHistory, setUptimeHistory] = useState<any[]>([]);

  const fetchMonitoringData = async () => {
    try {
      const [hRes, mRes] = await Promise.all([
        api.get('/monitoring/health'),
        api.get('/monitoring/metrics')
      ]);
      setHealth(hRes.data);
      setMetrics(mRes.data);
      
      setUptimeHistory(prev => {
        const newData = [...prev, { 
          time: new Date().toLocaleTimeString(), 
          memory: Math.round((mRes.data.memory?.rss || 0) / 1024 / 1024) 
        }].slice(-10);
        return newData;
      });
    } catch (error) {
      console.error("Error loading monitoring data", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonitoringData();
    const interval = setInterval(fetchMonitoringData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading && !metrics) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-500 font-bold tracking-tight">Cargando telemetría del sistema...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Estado del Sistema</h1>
          <p className="text-xs text-slate-500 mt-0.5">Telemetría y salud de la infraestructura en tiempo real.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-control text-[11px] font-bold uppercase tracking-wider border border-emerald-200/60 shadow-2xs">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            En Línea
          </div>
          <button 
            onClick={fetchMonitoringData}
            className="p-2 bg-white border border-slate-200 rounded-control text-slate-600 hover:bg-slate-50 transition-all shadow-2xs cursor-pointer"
            title="Refrescar métricas"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      {/* Health Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <HealthCard 
          name="Base de Datos" 
          status={health?.services?.database} 
          icon={Database} 
          details="PostgreSQL (Railway Prod)" 
        />
        <HealthCard 
          name="Servidor API" 
          status={health?.services?.api} 
          icon={Server} 
          details={`Runtime Node.js | ${metrics?.uptime ? Math.round(metrics.uptime / 60) : 0}m de uptime`} 
        />
        <HealthCard 
          name="Motor de IA" 
          status="UP" 
          icon={Cpu} 
          details="Gemini 2.0 Flash (External Proxy)" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Memory Chart */}
        <div className="lg:col-span-2 bg-white p-4 sm:p-5 rounded-card shadow-2xs border border-slate-200/80 flex flex-col justify-between">
           <div className="flex items-center justify-between mb-4">
             <div>
               <h3 className="text-base font-bold text-slate-900 tracking-tight">Memoria del Proceso (RSS)</h3>
               <p className="text-xs text-slate-500 font-medium">Uso dinámico de recursos en el servidor backend.</p>
             </div>
             <div className="w-9 h-9 bg-blue-50 rounded-control flex items-center justify-center text-blue-600">
               <HardDrive size={18} />
             </div>
           </div>
           
           <div className="h-[250px] w-full flex-1">
             <ResponsiveContainer width="100%" height="100%">
               <AreaChart data={uptimeHistory}>
                 <defs>
                   <linearGradient id="colorMem" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.2}/>
                     <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                   </linearGradient>
                 </defs>
                 <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                 <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 600 }} />
                 <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94A3B8', fontWeight: 600 }} unit="MB" />
                 <Tooltip 
                   contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', fontSize: '12px', fontWeight: 600 }}
                 />
                 <Area type="monotone" dataKey="memory" stroke="#3B82F6" strokeWidth={3} fillOpacity={1} fill="url(#colorMem)" animationDuration={1000} />
               </AreaChart>
             </ResponsiveContainer>
           </div>
        </div>

        {/* Resources Summary */}
        <div className="flex flex-col gap-3">
           <MetricSummaryCard 
             title="Carga de Datos" 
             value={metrics?.audit_logs_total || 0} 
             label="Registros en Auditoría" 
             icon={History}
             color="blue"
           />
           <MetricSummaryCard 
             title="Conexiones" 
             value={metrics?.users_total || 0} 
             label="Cuentas Registradas" 
             icon={Activity}
             color="emerald"
           />
           
           <div className="bg-slate-900 p-4 rounded-card text-white overflow-hidden relative group mt-auto shadow-sm border border-slate-800">
              <div className="relative z-10">
                <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Metadata de Sistema</p>
                <div className="mt-3 space-y-2 font-mono text-[11px]">
                   <div className="flex justify-between items-center pb-1.5 border-b border-slate-800">
                     <span className="text-slate-400">Node Version:</span>
                     <span className="font-bold">v20.11.0</span>
                   </div>
                   <div className="flex justify-between items-center pb-1.5 border-b border-slate-800">
                     <span className="text-slate-400">V8 Heap Limit:</span>
                     <span className="font-bold">4.0 GB</span>
                   </div>
                   <div className="flex justify-between items-center pb-1.5 border-b border-slate-800">
                     <span className="text-slate-400">Env Status:</span>
                     <span className="text-emerald-400 font-bold tracking-wider">STABLE</span>
                   </div>
                   <div className="flex justify-between items-center">
                     <span className="text-slate-400">Region:</span>
                     <span className="font-bold">South-America</span>
                   </div>
                </div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

const HealthCard: React.FC<{name: string, status: string, icon: any, details: string}> = ({ name, status, icon: Icon, details }) => (
  <motion.div 
    whileHover={{ y: -2 }}
    className="bg-white p-4 rounded-card shadow-2xs border border-slate-200/80 transition-all group"
  >
    <div className="flex items-center justify-between mb-3">
      <div className="w-9 h-9 bg-slate-50 rounded-control flex items-center justify-center text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
        <Icon size={18} />
      </div>
      <div className={cn(
        "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 border",
        status === 'UP' ? "bg-emerald-50 text-emerald-700 border-emerald-200/60" : "bg-red-50 text-red-700 border-red-200/60"
      )}>
        <span className={cn("w-1.5 h-1.5 rounded-full", status === 'UP' ? "bg-emerald-500" : "bg-red-500")} />
        {status || 'OFFLINE'}
      </div>
    </div>
    <h4 className="font-bold text-slate-900 tracking-tight text-sm">{name}</h4>
    <p className="text-[11px] text-slate-400 mt-0.5 font-medium">{details}</p>
  </motion.div>
);

const MetricSummaryCard: React.FC<{title: string, value: number, label: string, icon: any, color: string}> = ({ title, value, label, icon: Icon, color }) => (
  <div className="bg-white p-4 rounded-card shadow-2xs border border-slate-200/80 group transition-all hover:bg-slate-50/50">
     <div className="flex items-center gap-3">
       <div className={cn(
         "w-10 h-10 rounded-control flex items-center justify-center shrink-0",
         color === 'blue' ? "bg-blue-50 text-blue-600" : "bg-emerald-50 text-emerald-600"
       )}>
         <Icon size={20} />
       </div>
       <div>
         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{title}</p>
         <div className="flex items-baseline gap-1.5 mt-0.5">
           <span className="text-xl font-bold text-slate-900 tracking-tight">{value.toLocaleString()}</span>
           <span className="text-[10px] font-semibold text-slate-400 uppercase">{label}</span>
         </div>
       </div>
     </div>
  </div>
);

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}

export default Monitoring;
