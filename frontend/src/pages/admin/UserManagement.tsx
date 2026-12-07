import React, { useEffect, useState } from 'react';
import api from '../../lib/http';
import { downloadCsv } from '../../lib/csv';
import { 
  Search, 
  Filter, 
  Download, 
  MoreVertical, 
  Mail, 
  Shield, 
  Clock,
  UserCheck,
  UserX,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status?: string;
  createdAt: string;
  _count?: {
    serviceRequests: number;
  };
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get('/admin/users');
      setUsers(response.data);
    } catch (error) {
      console.error("Error fetching users", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleSuspend = async (user: User) => {
    const isSuspended = user.status === 'SUSPENDED';
    const actionText = isSuspended ? 'reactivar' : 'suspender';
    if (!confirm(`¿Estás seguro de que deseas ${actionText} la cuenta de "${user.name || user.email}"?`)) {
      return;
    }

    setActionLoading(user.id);
    try {
      const endpoint = isSuspended 
        ? `/admin/users/${user.id}/reactivate` 
        : `/admin/users/${user.id}/suspend`;
      await api.post(endpoint);
      setUsers(prev => prev.map(u => {
        if (u.id === user.id) {
          return { ...u, status: isSuspended ? 'ACTIVE' : 'SUSPENDED' };
        }
        return u;
      }));
    } catch (err: any) {
      alert(err.response?.data?.error || `Error al ${actionText} usuario`);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      (user.name?.toLowerCase().includes(searchTerm.toLowerCase()) || '') ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-4 pb-8 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Gestión de Usuarios</h1>
          <p className="text-xs text-slate-500 mt-0.5">Control de acceso, suspensión y perfiles de la plataforma.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => downloadCsv(`usuarios-${new Date().toISOString().slice(0, 10)}`, filteredUsers, [
              { header: 'Nombre', value: (u: any) => u.name },
              { header: 'Correo', value: (u: any) => u.email },
              { header: 'Rol', value: (u: any) => u.role },
              { header: 'Estado', value: (u: any) => u.status },
              { header: 'Solicitudes', value: (u: any) => u._count?.serviceRequests ?? 0 },
              { header: 'Registrado', value: (u: any) => new Date(u.createdAt).toLocaleDateString('es-CL') },
            ])}
            disabled={filteredUsers.length === 0}
            className="btn-ghost !min-h-[34px] !py-1.5 !px-3 text-xs disabled:opacity-40 bg-white border border-slate-200 hover:bg-slate-50"
          >
            Exportar CSV
          </button>
          <button
            onClick={fetchUsers}
            className="p-2 bg-white border border-slate-200 rounded-control text-slate-600 hover:bg-slate-50 transition-all shadow-2xs cursor-pointer"
            title="Actualizar lista"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <div className="bg-white p-3 rounded-card border border-slate-200/80 shadow-2xs flex flex-col md:flex-row gap-2.5 items-center">
        <div className="flex-1 flex items-center gap-2.5 bg-slate-50 px-3 py-1.5 rounded-control border border-slate-200/80 w-full font-medium">
          <Search size={15} className="text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por nombre o email..." 
            className="bg-transparent border-none focus:outline-hidden text-xs w-full text-slate-800 placeholder-slate-400"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-control px-2.5 py-1.5 text-xs font-semibold text-slate-700">
            <Filter size={14} className="text-slate-400" />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-transparent border-none focus:outline-hidden text-xs font-semibold cursor-pointer text-slate-700"
            >
              <option value="ALL">Todos los roles</option>
              <option value="USER">Usuarios</option>
              <option value="MECHANIC">Prestadores</option>
              <option value="ADMIN">Administradores</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-card shadow-2xs border border-slate-200/80 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-100">
                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Usuario</th>
                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Rol</th>
                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Estado</th>
                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Actividad</th>
                <th className="px-4 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Registro</th>
                <th className="px-4 py-2.5 text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <AnimatePresence mode="popLayout">
                {filteredUsers.map((user, index) => {
                  const isSuspended = user.status === 'SUSPENDED';
                  const isDeleted = user.status === 'DELETED';
                  const isBusy = actionLoading === user.id;

                  return (
                    <motion.tr 
                      key={user.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.02 }}
                      className={`group hover:bg-slate-50/60 transition-colors ${isSuspended ? 'bg-red-50/20' : ''}`}
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-2xs shrink-0 ${
                            isSuspended 
                              ? 'bg-red-100 text-red-600' 
                              : isDeleted
                              ? 'bg-slate-200 text-slate-500'
                              : 'bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-600'
                          }`}>
                            {user.name?.charAt(0) || user.email.charAt(0).toUpperCase()}
                          </div>
                          <div className="space-y-0.5 min-w-0">
                            <p className="text-xs font-bold text-slate-900 leading-tight truncate">
                              {user.name || 'Usuario Anónimo'}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium truncate">
                              <Mail size={10} />
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1 w-fit",
                          user.role === 'ADMIN' ? 'bg-purple-50 text-purple-700 border border-purple-200/60' : 
                          user.role === 'MECHANIC' ? 'bg-orange-50 text-orange-700 border border-orange-200/60' : 'bg-blue-50 text-blue-700 border border-blue-200/60'
                        )}>
                          <Shield size={10} />
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={cn(
                          "px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1 w-fit border",
                          isSuspended ? 'bg-red-100 text-red-700' :
                          isDeleted ? 'bg-slate-100 text-slate-600' :
                          'bg-emerald-50 text-emerald-700'
                        )}>
                          {isSuspended ? '🚫 Suspendido' : isDeleted ? '⚪ Baja' : '✓ Activo'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-800 tracking-tight">{user._count?.serviceRequests || 0}</span>
                          <span className="text-[10px] text-slate-400 font-medium">solicitudes</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-slate-500 font-medium">
                         <div className="flex items-center gap-1.5">
                           <Clock size={12} className="text-slate-400" />
                           {new Date(user.createdAt).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })}
                         </div>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {!isDeleted && (
                            <button 
                              onClick={() => handleToggleSuspend(user)}
                              disabled={isBusy || user.role === 'ADMIN'}
                              className={`p-1.5 rounded-control transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold ${
                                isSuspended 
                                  ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100' 
                                  : 'text-rose-600 hover:text-rose-700 hover:bg-rose-50'
                              } disabled:opacity-40 disabled:cursor-not-allowed`}
                              title={user.role === 'ADMIN' ? 'No se puede suspender administradores' : isSuspended ? 'Reactivar usuario' : 'Suspender usuario'}
                            >
                              {isSuspended ? <UserCheck size={14} /> : <UserX size={14} />}
                              <span className="hidden lg:inline text-[11px]">{isSuspended ? 'Reactivar' : 'Suspender'}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

function cn(...inputs: any[]) {
    return inputs.filter(Boolean).join(' ');
}

export default UserManagement;
