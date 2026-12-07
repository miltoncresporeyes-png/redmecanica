import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, RefreshCw, Search } from 'lucide-react';
import api from '../../lib/http';
import { downloadCsv } from '../../lib/csv';

interface Lead {
  id: string;
  email: string;
  discountCode?: string | null;
  createdAt: string;
}

interface LeadStats {
  total: number;
  today: number;
  thisWeek: number;
}

const PAGE_SIZE = 25;

const LeadsAdmin: React.FC = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [l, s] = await Promise.all([api.get('/admin/launch-leads'), api.get('/admin/launch-leads/stats')]);
      setLeads(Array.isArray(l.data?.leads) ? l.data.leads : []);
      setStats(s.data);
    } catch (e: any) {
      setError(e?.response?.data?.error || 'No se pudieron cargar los leads.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? leads.filter((l) => l.email.toLowerCase().includes(q) || (l.discountCode || '').toLowerCase().includes(q)) : leads;
  }, [leads, query]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [query]);

  const exportCsv = () =>
    downloadCsv(`leads-${new Date().toISOString().slice(0, 10)}`, filtered, [
      { header: 'Correo', value: (l) => l.email },
      { header: 'Código de descuento', value: (l) => l.discountCode },
      { header: 'Fecha de registro', value: (l) => new Date(l.createdAt).toLocaleString('es-CL') },
    ]);

  return (
    <div className="space-y-4 pb-8 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Leads de lanzamiento</h1>
          <p className="text-xs text-slate-500 mt-0.5">Personas que dejaron su correo para recibir el código de descuento.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn-ghost !min-h-[34px] !py-1.5 !px-3 text-xs bg-white border border-slate-200 hover:bg-slate-50" aria-label="Actualizar">
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Actualizar
          </button>
          <button onClick={exportCsv} disabled={filtered.length === 0} className="btn-primary !min-h-[34px] !py-1.5 !px-3 text-xs disabled:opacity-50">
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> Exportar CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { label: 'Total', value: stats?.total },
          { label: 'Hoy', value: stats?.today },
          { label: 'Últimos 7 días', value: stats?.thisWeek },
        ].map((k) => (
          <div key={k.label} className="bg-white border border-slate-200/80 rounded-card p-3.5 shadow-2xs">
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{k.label}</p>
            <p className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{k.value ?? '—'}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200/80 rounded-card overflow-hidden shadow-2xs">
        <div className="p-3 border-b border-slate-100 bg-white">
          <label htmlFor="lead-search" className="sr-only">Buscar lead</label>
          <div className="flex items-center gap-2.5 bg-slate-50 px-3 py-1.5 rounded-control border border-slate-200/80">
            <Search className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <input id="lead-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por correo o código…" className="bg-transparent border-none focus:outline-hidden text-xs w-full min-h-0 text-slate-800 placeholder-slate-400 font-medium" />
          </div>
        </div>

        {error ? (
          <p role="alert" className="p-4 text-xs text-rose-600">{error}</p>
        ) : loading ? (
          <p className="p-4 text-xs text-slate-500">Cargando…</p>
        ) : filtered.length === 0 ? (
          <p className="p-8 text-xs text-slate-500 text-center">No hay leads{query ? ' que coincidan' : ' registrados todavía'}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                  <th scope="col" className="px-4 py-2.5 font-bold">Correo</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Código</th>
                  <th scope="col" className="px-4 py-2.5 font-bold">Registrado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-2.5 font-medium text-slate-900">{l.email}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700">{l.discountCode || '—'}</td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">{new Date(l.createdAt).toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered.length > PAGE_SIZE && (
          <div className="px-4 py-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 bg-slate-50/70">
            <span>Página {current} de {pages} · {filtered.length} leads</span>
            <div className="flex gap-1.5">
              <button disabled={current <= 1} onClick={() => setPage(current - 1)} className="btn-ghost !min-h-[30px] !py-1 !px-2.5 text-xs disabled:opacity-40">Anterior</button>
              <button disabled={current >= pages} onClick={() => setPage(current + 1)} className="btn-ghost !min-h-[30px] !py-1 !px-2.5 text-xs disabled:opacity-40">Siguiente</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeadsAdmin;
