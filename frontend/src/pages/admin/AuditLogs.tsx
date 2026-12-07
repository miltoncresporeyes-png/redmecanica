import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Globe, Monitor, RefreshCw, Search, ShieldAlert, User } from 'lucide-react';
import api from '../../lib/http';
import { downloadCsv } from '../../lib/csv';

interface AuditLog {
  id: string;
  action: string;
  resource: string;
  resourceId?: string | null;
  userId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
}

const PAGE_SIZE = 25;

const actionTone = (action: string) =>
  action.includes('REGISTER') || action.includes('CREATE') || action.includes('APPROVE') ? 'bg-emerald-100 text-emerald-700'
  : action.includes('LOGIN') ? 'bg-blue-100 text-blue-700'
  : action.includes('SUSPEND') || action.includes('REJECT') || action.includes('DELETE') ? 'bg-red-100 text-red-700'
  : 'bg-gray-100 text-gray-700';

const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [actions, setActions] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  // Cualquier cambio de filtro vuelve a la primera pagina
  useEffect(() => { setPage(1); }, [debouncedSearch, action, from, to]);

  const buildParams = useCallback((p: number, limit: number) => {
    const params: Record<string, string> = { page: String(p), limit: String(limit) };
    if (debouncedSearch) params.search = debouncedSearch;
    if (action) params.action = action;
    if (from) params.from = from;
    if (to) params.to = to;
    return params;
  }, [debouncedSearch, action, from, to]);

  const requestSeq = useRef(0);

  const fetchLogs = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/admin/audit', { params: buildParams(page, PAGE_SIZE) });
      if (seq !== requestSeq.current) return; // llego una respuesta mas nueva: descartar esta
      setLogs(data.logs || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
      if (Array.isArray(data.actions)) setActions(data.actions);
    } catch (e: any) {
      if (seq !== requestSeq.current) return;
      setError(e?.response?.data?.error || 'No se pudo cargar el rastro de auditoría.');
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [buildParams, page]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const exportCsv = async () => {
    try {
      // Exporta todo lo que coincide con los filtros (hasta 5 paginas de 100 = 500 registros)
      const all: AuditLog[] = [];
      for (let p = 1; p <= 5; p++) {
        const { data } = await api.get('/admin/audit', { params: buildParams(p, 100) });
        all.push(...(data.logs || []));
        if (p >= (data.pages || 1)) break;
      }
      downloadCsv(`auditoria-${new Date().toISOString().slice(0, 10)}`, all, [
        { header: 'Fecha', value: (l) => new Date(l.createdAt).toLocaleString('es-CL') },
        { header: 'Acción', value: (l) => l.action },
        { header: 'Recurso', value: (l) => l.resource },
        { header: 'ID recurso', value: (l) => l.resourceId },
        { header: 'Usuario', value: (l) => l.userId || 'SISTEMA' },
        { header: 'IP', value: (l) => l.ipAddress },
        { header: 'Navegador', value: (l) => l.userAgent },
      ]);
    } catch {
      setError('No se pudo exportar el rastro.');
    }
  };

  const clearFilters = () => { setSearch(''); setAction(''); setFrom(''); setTo(''); };
  const hasFilters = Boolean(search || action || from || to);

  return (
    <div className="space-y-4 pb-8 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Rastro de auditoría</h1>
          <p className="text-xs text-slate-500 mt-0.5">Historial de acciones realizadas en la plataforma.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchLogs} className="btn-ghost !min-h-[34px] !py-1.5 !px-3 text-xs bg-white border border-slate-200 hover:bg-slate-50" aria-label="Actualizar">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" /> Actualizar
          </button>
          <button onClick={exportCsv} disabled={total === 0} className="btn-primary !min-h-[34px] !py-1.5 !px-3 text-xs disabled:opacity-50">
            <Download className="w-3.5 h-3.5" aria-hidden="true" /> Exportar CSV
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-white p-3 rounded-card border border-slate-200/80 shadow-2xs grid gap-2.5 md:grid-cols-[1fr_auto_auto_auto_auto] items-end text-xs">
        <div>
          <label htmlFor="audit-search" className="block text-[11px] font-semibold text-slate-600 mb-1">Buscar</label>
          <div className="flex items-center gap-2 bg-slate-50 px-2.5 py-1.5 rounded-control border border-slate-200/80">
            <Search className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <input id="audit-search" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Acción, recurso o ID de usuario…" className="bg-transparent border-none focus:outline-hidden text-xs w-full text-slate-800 placeholder-slate-400 font-medium" />
          </div>
        </div>
        <div>
          <label htmlFor="audit-action" className="block text-[11px] font-semibold text-slate-600 mb-1">Acción</label>
          <select id="audit-action" value={action} onChange={(e) => setAction(e.target.value)} className="input-market !w-full md:!w-44 text-xs py-1.5 px-2.5">
            <option value="">Todas</option>
            {actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="audit-from" className="block text-[11px] font-semibold text-slate-600 mb-1">Desde</label>
          <input id="audit-from" type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="input-market text-xs py-1.5 px-2.5" />
        </div>
        <div>
          <label htmlFor="audit-to" className="block text-[11px] font-semibold text-slate-600 mb-1">Hasta</label>
          <input id="audit-to" type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="input-market text-xs py-1.5 px-2.5" />
        </div>
        <button onClick={clearFilters} disabled={!hasFilters} className="btn-ghost !min-h-[34px] !py-1.5 !px-3 text-xs disabled:opacity-40 bg-white border border-slate-200">Limpiar</button>
      </div>

      <div className="bg-white rounded-card border border-slate-200/80 shadow-2xs overflow-hidden">
        {error ? (
          <p role="alert" className="p-4 text-xs text-rose-600">{error}</p>
        ) : loading && logs.length === 0 ? (
          <p className="p-4 text-xs text-slate-500">Cargando…</p>
        ) : logs.length === 0 ? (
          <p className="p-8 text-xs text-slate-500 text-center">No hay registros{hasFilters ? ' con esos filtros' : ''}.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                  <th scope="col" className="px-4 py-2.5">Acción</th>
                  <th scope="col" className="px-4 py-2.5">Recurso</th>
                  <th scope="col" className="px-4 py-2.5">Usuario</th>
                  <th scope="col" className="px-4 py-2.5">Origen</th>
                  <th scope="col" className="px-4 py-2.5">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-7 h-7 rounded-control flex items-center justify-center shrink-0 ${actionTone(log.action)}`} aria-hidden="true">
                          <ShieldAlert className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-xs font-bold text-slate-900">{log.action}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-700">
                      {log.resource}
                      {log.resourceId && <span className="ml-1.5 text-[10px] bg-slate-100 text-slate-600 px-1 py-0.5 rounded font-mono">#{log.resourceId.split('-')[0]}</span>}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-700">
                      <span className="inline-flex items-center gap-1.5"><User className="w-3 h-3 text-slate-400" aria-hidden="true" />{log.userId ? `${log.userId.split('-')[0]}…` : 'SISTEMA'}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">
                      <p className="inline-flex items-center gap-1.5"><Globe className="w-3 h-3 text-slate-400" aria-hidden="true" />{log.ipAddress || 'IP desconocida'}</p>
                      <p className="inline-flex items-center gap-1.5 max-w-[180px] truncate" title={log.userAgent || ''}><Monitor className="w-3 h-3 shrink-0 text-slate-400" aria-hidden="true" /><span className="truncate">{log.userAgent || 'Navegador desconocido'}</span></p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-700 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('es-CL', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 py-2.5 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 text-xs text-slate-600">
          <p>
            {total === 0 ? '0 registros' : `Mostrando ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} de ${total}`}
          </p>
          <div className="flex items-center gap-1.5">
            <button disabled={page <= 1 || loading} onClick={() => setPage(page - 1)} aria-label="Página anterior" className="btn-ghost !min-h-[30px] !py-1 !px-2.5 disabled:opacity-40 text-xs"><ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" /></button>
            <span className="text-xs text-slate-600 min-w-[80px] text-center">Página {page} de {pages}</span>
            <button disabled={page >= pages || loading} onClick={() => setPage(page + 1)} aria-label="Página siguiente" className="btn-ghost !min-h-[30px] !py-1 !px-2.5 disabled:opacity-40 text-xs"><ChevronRight className="w-3.5 h-3.5" aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditLogs;
