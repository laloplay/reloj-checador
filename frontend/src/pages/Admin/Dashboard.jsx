import { useEffect, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  LayoutDashboard,
  Smartphone,
  Users,
  Users2,
} from 'lucide-react';
import api from '../../services/api';
import { AuthContext } from '../../context/AuthContext';

const quickActions = [
  {
    to: '/admin/registros',
    label: 'Registros',
    description: 'Consultar entradas y salidas',
    icon: Clock3,
    accent: 'amber',
  },
  {
    to: '/admin/empleados',
    label: 'Empleados',
    description: 'Gestionar personal',
    icon: Users,
    accent: 'blue',
  },
  {
    to: '/admin/dispositivos',
    label: 'Dispositivos',
    description: 'Aprobar o rechazar equipos',
    icon: Smartphone,
    accent: 'rose',
  },
];

const accentStyles = {
  blue: {
    card: 'border-sky-300/25 bg-sky-500/15 shadow-sky-950/30',
    icon: 'text-sky-100 bg-sky-400/25 border-sky-200/45 shadow-inner',
    value: 'text-sky-200',
  },
  rose: {
    card: 'border-rose-300/25 bg-rose-500/15 shadow-rose-950/30',
    icon: 'text-rose-100 bg-rose-400/25 border-rose-200/45 shadow-inner',
    value: 'text-rose-200',
  },
  emerald: {
    card: 'border-emerald-300/25 bg-emerald-500/15 shadow-emerald-950/30',
    icon: 'text-emerald-100 bg-emerald-400/25 border-emerald-200/45 shadow-inner',
    value: 'text-emerald-200',
  },
  amber: {
    card: 'border-amber-300/25 bg-amber-500/15 shadow-amber-950/30',
    icon: 'text-amber-100 bg-amber-400/25 border-amber-200/45 shadow-inner',
    value: 'text-amber-200',
  },
  cyan: {
    card: 'border-[#85CED1]/30 bg-[#17717F]/25 shadow-[#0E3A42]/30',
    icon: 'text-[#F3FAFA] bg-[#85CED1]/28 border-[#85CED1]/50 shadow-inner',
    value: 'text-[#85CED1]',
  },
};

export function AdminDashboard() {
  const auth = useContext(AuthContext);
  const [resumen, setResumen] = useState({
    totalEmpleados: 0,
    dispositivosPendientes: 0,
    checadasHoy: 0,
    facialesPendientes: 0,
  });
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    cargarResumen();
  }, []);

  const cargarResumen = async () => {
    try {
      setCargando(true);
      const [empleadosRes, dispositivosRes, reporteDiaRes, facialesRes] = await Promise.all([
        api.get('/empleados'),
        api.get('/dispositivos'),
        api.get('/reportes/dia'),
        api.get('/empleados/pendientes-facial'),
      ]);

      const totalEmpleados = empleadosRes.data.filter(e => e.activo).length;
      const dispositivosPendientes = dispositivosRes.data.filter(
        d => d.estado === 'pendiente'
      ).length;
      const checadasHoy = reporteDiaRes.data.total_checadas || 0;
      const facialesPendientes = facialesRes.data.length || 0;

      setResumen({
        totalEmpleados,
        dispositivosPendientes,
        checadasHoy,
        facialesPendientes,
      });
    } catch (error) {
      console.error('Error al cargar resumen:', error);
    } finally {
      setCargando(false);
    }
  };

  if (cargando) {
    return (
      <div className="relative flex min-h-[70vh] items-center justify-center">
        <div className="relative text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-2 border-white/25 border-b-[#85CED1]" />
          <p className="tracking-wide text-[#F3FAFA]/85">Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-full text-[#F3FAFA]">
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        <section className="apple-glass-panel overflow-hidden rounded-4xl p-5 sm:p-6 lg:p-8">
          <h1 className="text-3xl font-medium tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_14px_rgba(14,58,66,0.35)] sm:text-4xl lg:text-5xl">
            Bienvenido, <span className="font-semibold text-[#C8F4F6]">{auth.admin?.username}</span>
          </h1>
        </section>

        <section className="grid gap-4">
          <div className="apple-glass-panel rounded-4xl p-5 sm:p-6">
            <div className="flex items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-medium tracking-tight text-[#F3FAFA] sm:text-2xl">
                  Ir a una sección
                </h2>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                const accent = accentStyles[action.accent] || accentStyles.blue;

                return (
                  <Link
                    key={action.to}
                    to={action.to}
                    className="apple-glass-pill group rounded-3xl p-4 transition duration-300 hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${accent.icon}`}>
                          <Icon size={20} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-[#F3FAFA]">{action.label}</h3>
                          <p className="mt-0.5 text-sm text-[#F3FAFA]/75">{action.description}</p>
                        </div>
                      </div>
                      <ArrowRight size={18} className="text-[#F3FAFA]/70 transition group-hover:translate-x-1 group-hover:text-white" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
