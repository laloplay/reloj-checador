import { useEffect, useState, useContext } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building,
  Briefcase,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  ClipboardList,
  Clock,
  DollarSign,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { Logo } from '../components/Logo';
import api from '../services/api';

const navigationItems = [
    { type: 'link', path: '/admin/dashboard', label: 'Panel De Control', icon: LayoutDashboard },
    {
        type: 'group',
        key: 'gestion-personal',
        label: 'Gestión de personal',
        items: [
            { path: '/admin/empleados', label: 'Empleados', icon: Users },
            { path: '/admin/puestos', label: 'Puestos', icon: Briefcase },
            { path: '/admin/turnos', label: 'Turnos', icon: Clock },
            { path: '/admin/sucursales', label: 'Sucursales', icon: Building },
        ],
    },
    {
        type: 'group',
        key: 'asistencia',
        label: 'Asistencia y calendario',
        items: [
            { path: '/admin/registros', label: 'Registros', icon: ClipboardList },
            { path: '/admin/ausencias', label: 'Ausencias', icon: CalendarRange },
            { path: '/admin/festivos', label: 'Festivos', icon: CalendarDays },
            { path: '/admin/nomina', label: 'Nómina', icon: DollarSign },
        ],
    },
];

const initialOpenGroups = navigationItems.reduce((accumulator, item) => {
  if (item.type === 'group') {
    accumulator[item.key] = false;
  }
  return accumulator;
}, {});

export function AdminLayout() {
  const auth = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const [openGroups, setOpenGroups] = useState(initialOpenGroups);
  const [facialesPendientes, setFacialesPendientes] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const cargarFacialesPendientes = async () => {
      try {
        const { data } = await api.get('/empleados/pendientes-facial');
        setFacialesPendientes(data.length || 0);
      } catch (error) {
        console.error('Error al cargar faciales pendientes:', error);
      }
    };

    cargarFacialesPendientes();
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setOpenGroups((current) => {
      const next = { ...current };

      navigationItems.forEach((navItem) => {
        if (navItem.type === 'group') {
          const isActiveGroup = navItem.items.some((item) => location.pathname === item.path);
          if (isActiveGroup) {
            next[navItem.key] = true;
          }
        }
      });

      return next;
    });
  }, [location.pathname]);

  const toggleGroup = (key) => {
    setOpenGroups((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  const handleLogout = () => {
    auth.logout();
    navigate('/admin/login');
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className="apple-aqua-bg apple-admin-surface relative flex min-h-screen overflow-x-clip text-[#F3FAFA]">
      {/* Volúmenes orgánicos fijos estilo wallpaper Apple Aqua Splash */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#85CED1]/45 blur-3xl sm:h-[28rem] sm:w-[28rem]" />
        <div className="absolute left-[22%] top-[10%] h-64 w-64 rounded-full bg-[#85CED1]/22 blur-3xl sm:h-96 sm:w-96" />
        <div className="absolute right-[-6%] top-[20%] h-72 w-72 rounded-full bg-[#85CED1]/40 blur-3xl sm:h-[26rem] sm:w-[26rem]" />
        <div className="absolute -bottom-28 right-[8%] h-80 w-80 rounded-full bg-[#0E3A42]/85 blur-3xl sm:h-[32rem] sm:w-[32rem]" />
        <div className="absolute bottom-[10%] left-[12%] h-64 w-64 rounded-full bg-[#17717F]/65 blur-2xl sm:h-96 sm:w-96" />
      </div>

      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Cerrar menú"
          onClick={closeMobileMenu}
          className="fixed inset-0 z-40 bg-[#0E3A42]/45 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`apple-glass-sidebar fixed inset-y-0 left-0 z-50 w-[86vw] max-w-sm px-4 py-4 transition-transform duration-300 md:sticky md:top-3 md:z-20 md:m-3 md:mr-0 md:h-[calc(100vh-1.5rem)] md:w-76 md:max-w-none md:translate-x-0 md:rounded-[2rem] md:px-4 md:py-5 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex h-full flex-col gap-4 md:gap-3">
          <div className="relative flex items-center justify-center py-1 md:py-2">
            <Logo size="header" className="mx-auto" />
            <button
              type="button"
              onClick={closeMobileMenu}
              className="apple-glass-pill absolute right-0 inline-flex h-10 w-10 items-center justify-center rounded-full text-[#F3FAFA] md:hidden"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="custom-scrollbar flex-1 space-y-2 overflow-y-auto pr-0.5">
            {navigationItems.map((navItem) => {
              if (navItem.type === 'link') {
                const isActive = location.pathname === navItem.path;
                const Icon = navItem.icon;
                return (
                  <Link
                    key={navItem.path}
                    to={navItem.path}
                    onClick={closeMobileMenu}
                    className={`flex items-center gap-3 rounded-full px-4 py-2.5 transition ${
                      isActive
                        ? 'apple-glass-primary font-semibold text-[#F3FAFA]'
                        : 'text-[#F3FAFA]/80 hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    <Icon size={18} />
                    <span className="flex-1 text-sm font-medium">{navItem.label}</span>
                  </Link>
                );
              }

              const isOpen = openGroups[navItem.key] ?? false;
              const groupHasActiveItem = navItem.items.some((item) => location.pathname === item.path);

              return (
                <div key={navItem.key} className="space-y-1.5">
                  <button
                    type="button"
                    onClick={() => toggleGroup(navItem.key)}
                    className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition ${
                      groupHasActiveItem
                        ? 'border-[#85CED1]/45 bg-[#0E3A42]/42 text-[#F3FAFA]'
                        : 'border-[#F3FAFA]/20 bg-[#0E3A42]/26 text-[#F3FAFA]/90 hover:border-[#F3FAFA]/35 hover:bg-[#0E3A42]/40 hover:text-white'
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em]">
                      {navItem.label}
                    </span>
                    <ChevronDown size={16} className={`transition-transform ${isOpen ? 'rotate-180' : 'rotate-0'}`} />
                  </button>

                  {isOpen && (
                    <div className="space-y-1 pl-1.5">
                      {navItem.items.map((item) => {
                        const isActive = location.pathname === item.path;
                        const Icon = item.icon;
                        const showBadge = item.path === '/admin/empleados' && facialesPendientes > 0;

                        return (
                          <Link
                            key={item.path}
                            to={item.path}
                            onClick={closeMobileMenu}
                            className={`flex items-center gap-3 rounded-full px-4 py-2.5 transition ${
                              isActive
                                ? 'apple-glass-primary font-semibold text-[#F3FAFA]'
                                : 'text-[#F3FAFA]/80 hover:bg-white/12 hover:text-white'
                            }`}
                          >
                            <Icon size={17} />
                            <span className="flex-1 text-sm font-medium">{item.label}</span>
                            {showBadge && (
                              <span className="ml-auto inline-flex min-w-6 items-center justify-center rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white ring-2 ring-white/30">
                                {facialesPendientes}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="space-y-2 border-t border-white/15 pt-3">
            <Link
              to="/admin/ajustes"
              onClick={closeMobileMenu}
              className={`flex w-full items-center gap-3 rounded-full px-4 py-2.5 transition ${
                ['/admin/ajustes', '/admin/dispositivos', '/admin/usuarios'].includes(location.pathname)
                  ? 'apple-glass-primary font-semibold text-[#F3FAFA]'
                  : 'text-[#F3FAFA]/80 hover:bg-white/12 hover:text-white'
              }`}
            >
              <Settings size={18} />
              <span className="text-sm font-medium">Ajustes</span>
            </Link>

            <button
              onClick={handleLogout}
              className="apple-glass-pill inline-flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium text-[#F3FAFA] transition hover:text-rose-200 active:scale-[0.98]"
            >
              <LogOut size={18} />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="apple-glass-panel sticky top-3 z-30 mx-3 mt-3 rounded-full px-3.5 py-2.5 md:hidden">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="apple-glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[#F3FAFA]"
              aria-label="Abrir menú"
            >
              <Menu size={20} />
            </button>

            <div className="flex min-w-0 flex-1 items-center justify-center text-center">
              <Logo size="header" className="mx-auto" />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="apple-glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[#F3FAFA]"
              aria-label="Cerrar sesión"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="min-h-full px-0 pb-0 md:px-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
