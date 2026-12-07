import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router';
import { 
  LayoutDashboard, 
  Users, 
  UserCog,
  CreditCard,
  Mail,
  Wrench, 
  ShieldAlert, 
  Activity, 
  Menu, 
  X,
  Bell,
  Search,
  LogOut,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../app/providers';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const navItems = [
  { label: 'Panel Principal', icon: LayoutDashboard, path: '/admin' },
  { label: 'Prestadores', icon: Users, path: '/admin/providers' },
  { label: 'Usuarios', icon: UserCog, path: '/admin/users' },
  { label: 'Suscripciones', icon: CreditCard, path: '/admin/subscriptions' },
  { label: 'Leads', icon: Mail, path: '/admin/leads' },
  { label: 'Servicios/Jobs', icon: Wrench, path: '/admin/jobs' },
  { label: 'Auditoría', icon: ShieldAlert, path: '/admin/audit' },
  { label: 'Monitoreo', icon: Activity, path: '/admin/monitoring' },
];

const getInitials = (name?: string | null, email?: string | null) => {
  if (name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }
  if (email) return email.slice(0, 2).toUpperCase();
  return 'AD';
};

const AdminLayout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const location = useLocation();
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  // Cerrar sidebar móvil en cambio de ruta
  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [location.pathname]);

  // Evitar scroll del body cuando el sidebar móvil está abierto
  useEffect(() => {
    if (isMobileSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isMobileSidebarOpen]);

  const currentItem = navItems.find((item) => {
    if (item.path === '/admin') {
      return location.pathname === '/admin' || location.pathname === '/admin/';
    }
    return location.pathname.startsWith(item.path);
  });

  const renderNavLinks = (isCollapsed: boolean) => (
    <nav className="space-y-1" aria-label="Navegación del panel de administración">
      {navItems.map((item) => {
        const isActive = item.path === '/admin' 
          ? (location.pathname === '/admin' || location.pathname === '/admin/')
          : location.pathname.startsWith(item.path);
        const Icon = item.icon;

        return (
          <Link
            key={item.path}
            to={item.path}
            title={isCollapsed ? item.label : undefined}
            className={cn(
              "flex items-center px-2.5 py-2 rounded-control transition-all duration-200 group relative select-none",
              isActive 
                ? "bg-blue-600 text-white font-semibold shadow-xs" 
                : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
            )}
          >
            <Icon 
              size={17} 
              className={cn("shrink-0 transition-colors", isActive ? "text-white" : "text-slate-400 group-hover:text-white")} 
            />
            
            {!isCollapsed && (
              <span className="ml-2.5 text-[13px] truncate font-medium">
                {item.label}
              </span>
            )}

            {isActive && !isCollapsed && (
              <span className="ml-auto w-1.5 h-1.5 bg-blue-200 rounded-full shrink-0" />
            )}

            {isCollapsed && (
              <div className="absolute left-full ml-2.5 px-2 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity whitespace-nowrap z-50 shadow-xl border border-slate-800">
                {item.label}
              </div>
            )}
          </Link>
        );
      })}
    </nav>
  );

  const renderFooterActions = (isCollapsed: boolean) => (
    <div className="space-y-0.5">
      <Link 
        to="/" 
        title={isCollapsed ? "Ir al sitio público" : undefined}
        className={cn(
          "w-full flex items-center px-2.5 py-1.5 text-slate-400 hover:bg-slate-800 hover:text-white rounded-control transition-all duration-200 group relative",
          isCollapsed && "justify-center"
        )}
      >
        <ExternalLink size={16} className="shrink-0 text-slate-400 group-hover:text-blue-400 transition-colors" />
        {!isCollapsed && (
          <span className="ml-2.5 text-[13px] font-medium">Ir al Sitio</span>
        )}
        {isCollapsed && (
          <div className="absolute left-full ml-2.5 px-2 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity whitespace-nowrap z-50 shadow-xl border border-slate-800">
            Ir al Sitio
          </div>
        )}
      </Link>

      <button 
        onClick={() => { logout(); navigate('/'); }}
        title={isCollapsed ? "Cerrar sesión" : undefined}
        className={cn(
          "w-full flex items-center px-2.5 py-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400 rounded-control transition-all duration-200 group relative text-left",
          isCollapsed && "justify-center"
        )}
      >
        <LogOut size={16} className="shrink-0 text-slate-400 group-hover:text-rose-400 transition-colors" />
        {!isCollapsed && (
          <span className="ml-2.5 text-[13px] font-medium">Cerrar sesión</span>
        )}
        {isCollapsed && (
          <div className="absolute left-full ml-2.5 px-2 py-1 bg-slate-900 text-white text-[11px] font-medium rounded-md opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity whitespace-nowrap z-50 shadow-xl border border-slate-800">
            Cerrar sesión
          </div>
        )}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900 text-xs sm:text-sm">
      {/* Mobile Drawer Overlay */}
      {isMobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 lg:hidden transition-opacity"
          onClick={() => setIsMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col shadow-2xl transition-transform duration-300 ease-in-out lg:hidden",
          isMobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Menú móvil de administración"
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent">
              RedMecánica
            </span>
            <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
              Admin
            </span>
          </div>
          <button 
            onClick={() => setIsMobileSidebarOpen(false)} 
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-control transition-colors"
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Nav Area */}
        <div className="flex-1 overflow-y-auto px-3 py-3 scrollbar-thin">
          {renderNavLinks(false)}
        </div>

        {/* Footer Area */}
        <div className="p-3 border-t border-slate-800/80 bg-slate-950/40 shrink-0">
          {renderFooterActions(false)}
        </div>
      </aside>

      {/* Desktop Sidebar (Fixed compact scale) */}
      <aside
        className={cn(
          "hidden lg:flex flex-col fixed inset-y-0 left-0 z-40 bg-slate-900 text-white border-r border-slate-800/80 transition-all duration-300 ease-in-out select-none",
          isSidebarOpen ? "w-56" : "w-16"
        )}
        aria-label="Navegación principal de administración"
      >
        {/* Brand Header */}
        <div className="h-14 px-3.5 flex items-center justify-between border-b border-slate-800/80 shrink-0">
          <div className={cn(
            "overflow-hidden transition-all duration-300 flex items-center gap-1.5", 
            isSidebarOpen ? "opacity-100 w-auto" : "opacity-0 w-0 pointer-events-none"
          )}>
            <span className="text-base font-bold bg-gradient-to-r from-blue-400 to-indigo-300 bg-clip-text text-transparent whitespace-nowrap">
              RedMecánica
            </span>
            <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 whitespace-nowrap">
              Admin
            </span>
          </div>

          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
            className={cn(
              "p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-control transition-colors",
              !isSidebarOpen && "mx-auto"
            )}
            title={isSidebarOpen ? "Colapsar menú" : "Expandir menú"}
            aria-label={isSidebarOpen ? "Colapsar menú" : "Expandir menú"}
          >
            {isSidebarOpen ? <X size={16} /> : <Menu size={18} />}
          </button>
        </div>

        {/* Scrollable Center Navigation */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3 scrollbar-thin">
          {renderNavLinks(!isSidebarOpen)}
        </div>

        {/* Docked Footer (Ir al sitio y Salir) */}
        <div className="p-2.5 border-t border-slate-800/80 bg-slate-950/40 shrink-0">
          {renderFooterActions(!isSidebarOpen)}
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={cn(
          "flex-1 flex flex-col min-h-screen transition-all duration-300 ease-in-out min-w-0",
          isSidebarOpen ? "lg:ml-56" : "lg:ml-16"
        )}
      >
        {/* Top Header (Compact h-14) */}
        <header className="h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-control transition-colors"
              aria-label="Abrir menú"
            >
              <Menu size={20} />
            </button>

            {/* Breadcrumb Context */}
            <nav className="flex items-center gap-1.5 text-xs font-medium text-slate-500" aria-label="Miga de pan">
              <span className="hidden sm:inline text-slate-400">Admin</span>
              <ChevronRight size={13} className="hidden sm:inline text-slate-300" />
              <span className="font-semibold text-slate-800 truncate">
                {currentItem?.label || 'Panel'}
              </span>
            </nav>
          </div>

          {/* Quick Search */}
          <div className="hidden md:flex items-center gap-2 bg-slate-100/80 hover:bg-slate-100 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100 focus-within:border-blue-400 px-3 py-1.5 rounded-control border border-slate-200/80 transition-all flex-1 max-w-xs">
            <Search size={14} className="text-slate-400 shrink-0" />
            <input 
              type="text" 
              placeholder="Buscar usuarios, prestadores o IDs..." 
              className="bg-transparent border-none focus:outline-hidden text-xs w-full font-medium text-slate-800 placeholder-slate-400"
            />
          </div>

          {/* Right Actions & User Pill */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button 
              className="relative p-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-control transition-all"
              title="Notificaciones"
              aria-label="Ver notificaciones"
            >
              <Bell size={17} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full ring-2 ring-white" />
            </button>

            <div className="h-5 w-px bg-slate-200 hidden sm:block" />

            {/* User Profile Pill (Compact & Crisp) */}
            <div className="flex items-center gap-2 bg-white pl-1 pr-2.5 py-0.5 rounded-full border border-slate-200/90 shadow-2xs">
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-white text-[11px] shadow-xs shrink-0 ring-2 ring-blue-50">
                {getInitials(user?.name, user?.email)}
              </div>
              <div className="text-left hidden sm:block leading-tight">
                <p className="text-xs font-semibold text-slate-800 truncate max-w-[125px]">
                  {user?.name || 'Administrador'}
                </p>
                <span className="inline-block text-[9px] font-bold text-blue-600 uppercase tracking-wider">
                  {user?.role || 'ADMIN'}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Routed Content (Compact Padding) */}
        <main className="p-3.5 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
