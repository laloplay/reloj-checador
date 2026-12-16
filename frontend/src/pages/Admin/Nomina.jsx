import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building,
  Calendar,
  CalendarDays,
  Clock3,
  DollarSign,
  Eye,
  FileText,
  Gift,
  MinusCircle,
  Plane,
  Printer,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { useAlert } from '../../context/AlertContext';

const LOGO_URL = 'https://i.postimg.cc/wvfqWVVS/LGO-SVG.png';

const CONDICIONES = {
  puntual: {
    label: 'Puntual',
    icon: UserCheck,
    color: 'text-emerald-100 bg-emerald-500/22 border-emerald-200/35',
  },
  retardo: {
    label: 'Retardo',
    icon: AlertTriangle,
    color: 'text-amber-100 bg-amber-500/24 border-amber-200/35',
  },
  falta: {
    label: 'Falta',
    icon: MinusCircle,
    color: 'text-rose-100 bg-rose-500/24 border-rose-200/35',
  },
  descanso: {
    label: 'Descanso',
    icon: Calendar,
    color: 'text-sky-100 bg-sky-500/22 border-sky-200/35',
  },
  festivo: {
    label: 'Día festivo',
    icon: CalendarDays,
    color: 'text-violet-100 bg-violet-500/22 border-violet-200/35',
  },
  permiso: {
    label: 'Permiso',
    icon: FileText,
    color: 'text-orange-100 bg-orange-500/22 border-orange-200/35',
  },
  vacaciones: {
    label: 'Vacaciones',
    icon: Plane,
    color: 'text-[#F3FAFA] bg-[#85CED1]/25 border-[#85CED1]/45',
  },
  cumpleanos: {
    label: 'Cumpleaños',
    icon: Gift,
    color: 'text-pink-100 bg-pink-500/22 border-pink-200/35',
  },
  previo_ingreso: {
    label: 'Previo a ingreso',
    icon: null,
    color: 'text-[#F3FAFA]/80 bg-[#0E3A42]/25 border-[#F3FAFA]/20',
  },
  futuro: {
    label: 'Futuro',
    icon: null,
    color: 'text-[#F3FAFA]/80 bg-[#0E3A42]/25 border-[#F3FAFA]/20',
  },
};

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

const toLocalISODate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getToday = () => toLocalISODate(new Date());

const getMonthStart = () => {
  const now = new Date();
  return toLocalISODate(new Date(now.getFullYear(), now.getMonth(), 1));
};

const formatearFecha = (fecha) => {
  if (!fecha) return '--/--/----';
  return new Date(`${String(fecha).slice(0, 10)}T12:00:00`).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatearHoraAmPm = (hora) => {
  if (!hora) return '';
  const match = String(hora).trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return String(hora);
  const horas24 = Number(match[1]);
  const minutos = match[2];
  if (Number.isNaN(horas24)) return String(hora);
  const sufijo = horas24 >= 12 ? 'p.m.' : 'a.m.';
  const horas12 = horas24 % 12 || 12;
  return `${String(horas12).padStart(2, '0')}:${minutos} ${sufijo}`;
};

const formatearHorarioTurno = (horaInicio, horaFin) => {
  if (!horaInicio && !horaFin) return 'Sin turno asignado';
  const inicio = formatearHoraAmPm(horaInicio) || '--:--';
  const fin = formatearHoraAmPm(horaFin) || '--:--';
  return `${inicio} – ${fin}`;
};

function generarDocumentoNominaGeneral({
  empleados,
  periodo,
  sucursalNombre,
  busquedaNombre,
}) {
  const gruposMap = new Map();
  let totalBaseGlobal = 0;
  let totalDescuentoGlobal = 0;
  let totalAjusteGlobal = 0;
  let totalNetoGlobal = 0;
  let totalFaltasGlobal = 0;

  empleados.forEach((emp) => {
    const key = emp.sucursal_id || 'sin-sucursal';
    if (!gruposMap.has(key)) {
      gruposMap.set(key, {
        nombre: emp.sucursal_nombre || 'Sin sucursal asignada',
        empleados: [],
        subtotalBase: 0,
        subtotalDescuento: 0,
        subtotalAjuste: 0,
        subtotalNeto: 0,
      });
    }
    const grupo = gruposMap.get(key);
    grupo.empleados.push(emp);
    grupo.subtotalBase = round2(grupo.subtotalBase + emp.salario_base);
    grupo.subtotalDescuento = round2(grupo.subtotalDescuento + emp.descuento);
    grupo.subtotalAjuste = round2(grupo.subtotalAjuste + (emp.ajuste_manual || 0));
    grupo.subtotalNeto = round2(grupo.subtotalNeto + emp.salario_neto);

    totalBaseGlobal = round2(totalBaseGlobal + emp.salario_base);
    totalDescuentoGlobal = round2(totalDescuentoGlobal + emp.descuento);
    totalAjusteGlobal = round2(totalAjusteGlobal + (emp.ajuste_manual || 0));
    totalNetoGlobal = round2(totalNetoGlobal + emp.salario_neto);
    totalFaltasGlobal += Number(emp.faltas || 0);
  });

  const grupos = [...gruposMap.values()];
  const fechaEmision = new Date().toLocaleString('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const seccionesHtml = grupos
    .map((grupo) => {
      const filas = grupo.empleados
        .map((emp, idx) => {
          return `
            <tr>
              <td class="col-num">${idx + 1}</td>
              <td class="col-emp">
                <div class="emp-name">${escapeHtml(emp.nombre_completo)}</div>
                <div class="emp-role">${escapeHtml(emp.puesto || 'Sin puesto')}</div>
              </td>
              <td class="col-money">${escapeHtml(formatCurrency(emp.salario_diario))}</td>
              <td class="col-metric">
                <span class="metric-pill pill-sage">${emp.dias_trabajados}</span>
              </td>
              <td class="col-metric">
                <span class="metric-pill pill-neutral">${emp.dias_justificados}</span>
              </td>
              <td class="col-metric">
                <span class="metric-pill ${emp.retardos > 0 ? 'pill-amber' : 'pill-neutral'}">${emp.retardos}</span>
              </td>
              <td class="col-metric">
                <span class="metric-pill ${emp.faltas > 0 ? 'pill-rose' : 'pill-neutral'}">${emp.faltas}</span>
              </td>
              <td class="col-money">${escapeHtml(formatCurrency(emp.salario_base))}</td>
              <td class="col-money ${emp.descuento > 0 ? 'txt-rose' : 'txt-muted'}">
                ${emp.descuento > 0 ? `- ${escapeHtml(formatCurrency(emp.descuento))}` : formatCurrency(0)}
              </td>
              <td class="col-money ${emp.ajuste_manual > 0 ? 'txt-blue' : emp.ajuste_manual < 0 ? 'txt-rose' : 'txt-muted'}">
                ${
                  emp.ajuste_manual > 0
                    ? `+ ${escapeHtml(formatCurrency(emp.ajuste_manual))}`
                    : emp.ajuste_manual < 0
                      ? `- ${escapeHtml(formatCurrency(Math.abs(emp.ajuste_manual)))}`
                      : formatCurrency(0)
                }
              </td>
              <td class="col-money col-neto">${escapeHtml(formatCurrency(emp.salario_neto))}</td>
              <td class="col-firma"></td>
            </tr>
          `;
        })
        .join('');

      return `
        <div class="branch-section">
          <div class="branch-banner">
            <div class="branch-title-wrap">
              <span class="branch-tag">Sucursal</span>
              <h2>${escapeHtml(grupo.nombre)}</h2>
            </div>
            <span class="branch-count">${grupo.empleados.length} ${
              grupo.empleados.length === 1 ? 'colaborador' : 'colaboradores'
            } · Subtotal Neto: ${escapeHtml(formatCurrency(grupo.subtotalNeto))}</span>
          </div>

          <table class="summary-table">
            <thead>
              <tr>
                <th class="col-num">#</th>
                <th class="col-emp">Colaborador / Puesto</th>
                <th class="col-money">Sueldo Diario</th>
                <th class="col-metric">Trab.</th>
                <th class="col-metric">Desc./Just.</th>
                <th class="col-metric">Ret.</th>
                <th class="col-metric">Faltas</th>
                <th class="col-money">Sueldo Período</th>
                <th class="col-money">Desc. Faltas</th>
                <th class="col-money">Ajuste</th>
                <th class="col-money">Neto a Pagar</th>
                <th class="col-firma">Firma de Recibido</th>
              </tr>
            </thead>
            <tbody>
              ${filas}
            </tbody>
            <tfoot>
              <tr class="subtotal-row">
                <td colspan="7" class="subtotal-label">Subtotal ${escapeHtml(grupo.nombre)}:</td>
                <td class="col-money">${escapeHtml(formatCurrency(grupo.subtotalBase))}</td>
                <td class="col-money txt-rose">${
                  grupo.subtotalDescuento > 0
                    ? `- ${escapeHtml(formatCurrency(grupo.subtotalDescuento))}`
                    : formatCurrency(0)
                }</td>
                <td class="col-money ${grupo.subtotalAjuste > 0 ? 'txt-blue' : grupo.subtotalAjuste < 0 ? 'txt-rose' : 'txt-muted'}">${
                  grupo.subtotalAjuste > 0
                    ? `+ ${escapeHtml(formatCurrency(grupo.subtotalAjuste))}`
                    : grupo.subtotalAjuste < 0
                      ? `- ${escapeHtml(formatCurrency(Math.abs(grupo.subtotalAjuste)))}`
                      : formatCurrency(0)
                }</td>
                <td class="col-money col-neto">${escapeHtml(formatCurrency(grupo.subtotalNeto))}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      `;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>&nbsp;</title>
  <style>
    @page {
      size: letter portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      width: 100%;
      margin: 0;
      padding: 0;
    }
    body {
      padding: 6mm 6mm;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #2c3e50;
      background: #ffffff;
      font-size: 10.5px;
      line-height: 1.38;
    }
    .doc-container {
      width: 100%;
      max-width: 100%;
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      background: #f4f7fa;
      color: #2c3e50;
      padding: 11px 15px;
      border-radius: 10px;
      border: 1px solid #dce4ec;
      border-bottom: 2px solid #8fa4b8;
      margin-bottom: 10px;
    }
    .brand-block {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .brand-logo {
      height: 40px;
      width: auto;
      object-fit: contain;
      display: block;
    }
    .brand-divider {
      width: 1px;
      height: 32px;
      background: #cfd9e3;
    }
    .doc-title-block h1 {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #2b3d4f;
    }
    .doc-title-block p {
      margin: 2px 0 0;
      font-size: 10px;
      color: #64748b;
    }
    .doc-meta {
      text-align: right;
      font-size: 9.5px;
      color: #526375;
      line-height: 1.42;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .doc-meta strong {
      color: #3b536b;
      font-weight: 600;
    }

    .summary-bar {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }
    .summary-item {
      background: #f9fbfd;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 7px 10px;
      text-align: center;
    }
    .summary-item.highlight {
      background: #eff6f2;
      border-color: #cde2d6;
    }
    .summary-item .num {
      display: block;
      font-size: 13.5px;
      font-weight: 700;
      color: #334155;
      font-variant-numeric: tabular-nums;
    }
    .summary-item .lbl {
      display: block;
      margin-top: 1px;
      font-size: 8px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
    }
    .num-sage { color: #35634f !important; }
    .num-blue { color: #426280 !important; }
    .num-rose { color: #8c4650 !important; }

    .branch-section {
      margin-bottom: 12px;
      page-break-inside: avoid;
    }
    .branch-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      background: #eef3f7;
      border: 1px solid #dce4ec;
      border-left: 3px solid #758da3;
      padding: 6px 12px;
      border-radius: 6px 6px 0 0;
    }
    .branch-title-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .branch-tag {
      font-size: 8px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      background: #dce6f0;
      color: #41586e;
      padding: 2px 6px;
      border-radius: 4px;
    }
    .branch-banner h2 {
      margin: 0;
      font-size: 11.5px;
      font-weight: 700;
      color: #2b3d4f;
    }
    .branch-count {
      font-size: 9.5px;
      font-weight: 600;
      color: #475569;
    }

    .summary-table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #dce4ec;
      border-top: none;
      font-size: 9.5px;
      background: #ffffff;
    }
    .summary-table th {
      background: #f6f8fb;
      color: #475569;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 8px;
      letter-spacing: 0.04em;
      padding: 6px 7px;
      border-bottom: 1px solid #dce4ec;
      text-align: left;
      white-space: nowrap;
    }
    .summary-table td {
      padding: 6px 7px;
      border-bottom: 1px solid #edf2f7;
      color: #334155;
      vertical-align: middle;
    }
    .summary-table tbody tr:nth-child(even) td {
      background: #fafcfe;
    }
    .subtotal-row td {
      background: #f4f7fa !important;
      border-top: 1px solid #cfd9e3;
      font-weight: 700;
      padding: 6px 7px;
    }
    .subtotal-label {
      text-align: right;
      color: #475569;
      text-transform: uppercase;
      font-size: 8.5px;
      letter-spacing: 0.05em;
    }
    .col-num {
      width: 24px;
      text-align: center !important;
      color: #94a3b8 !important;
      font-weight: 600;
    }
    .col-emp {
      width: 22%;
    }
    .emp-name {
      font-weight: 600;
      color: #1e293b;
      font-size: 10px;
    }
    .emp-role {
      font-size: 8.5px;
      color: #64748b;
    }
    .col-metric {
      width: 42px;
      text-align: center !important;
      white-space: nowrap;
    }
    .col-money {
      text-align: right !important;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 9.5px;
    }
    .col-neto {
      font-weight: 700;
      color: #2c5242 !important;
      background: #f5faf7 !important;
    }
    .col-firma {
      width: 105px;
      border-left: 1px dashed #cbd5e1;
    }
    .txt-rose { color: #8a434d !important; font-weight: 600; }
    .txt-blue { color: #3b5975 !important; font-weight: 600; }
    .txt-muted { color: #94a3b8 !important; }

    .metric-pill {
      display: inline-block;
      min-width: 22px;
      padding: 1.5px 5px;
      border-radius: 4px;
      font-size: 9px;
      font-weight: 600;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
    .pill-neutral { background: #f3f6f9; color: #526375; border: 1px solid #e2e8f0; }
    .pill-sage { background: #eff6f2; color: #386652; border: 1px solid #d5e6dd; }
    .pill-amber { background: #fbf6ee; color: #855d33; border: 1px solid #ebd9be; }
    .pill-rose { background: #faeff0; color: #8a434d; border: 1px solid #ebcfd3; }

    .grand-total-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #eef5f1;
      border: 1px solid #c5ddd0;
      border-left: 4px solid #487860;
      border-radius: 8px;
      padding: 9px 14px;
      margin-top: 8px;
      page-break-inside: avoid;
    }
    .grand-total-bar .gt-label {
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #2d4f3e;
    }
    .grand-total-bar .gt-sub {
      font-size: 9px;
      color: #527060;
      margin-top: 1px;
    }
    .grand-total-bar .gt-amount {
      font-size: 15px;
      font-weight: 800;
      color: #234735;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    .doc-footer {
      margin-top: 22px;
      padding-top: 12px;
      border-top: 1px solid #dce4ec;
      display: flex;
      justify-content: space-around;
      align-items: flex-end;
      page-break-inside: avoid;
      font-size: 9.5px;
      color: #64748b;
    }
    .signature-box {
      text-align: center;
      width: 200px;
    }
    .signature-line {
      border-bottom: 1px solid #64748b;
      height: 24px;
      margin-bottom: 5px;
    }
  </style>
</head>
<body>
  <div class="doc-container">
    <header class="doc-header">
      <div class="brand-block">
        <img src="${LOGO_URL}" alt="UNIFAM" class="brand-logo" crossorigin="anonymous" />
        <div class="brand-divider"></div>
        <div class="doc-title-block">
          <h1>Reporte Ejecutivo de Nómina</h1>
          <p>Concentrado de percepciones, descuentos por faltas y ajustes del período</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>Período:</strong> ${escapeHtml(formatearFecha(periodo?.inicio))} al ${escapeHtml(
          formatearFecha(periodo?.fin)
        )} (${escapeHtml(periodo?.dias_base_pago || 15)} días base)</div>
        <div><strong>Sucursal:</strong> ${escapeHtml(sucursalNombre)}</div>
        ${busquedaNombre ? `<div><strong>Filtro:</strong> "${escapeHtml(busquedaNombre)}"</div>` : ''}
        <div><strong>Emisión:</strong> ${escapeHtml(fechaEmision)}</div>
      </div>
    </header>

    <section class="summary-bar">
      <div class="summary-item">
        <span class="num">${empleados.length}</span>
        <span class="lbl">Colaboradores</span>
      </div>
      <div class="summary-item">
        <span class="num">${escapeHtml(formatCurrency(totalBaseGlobal))}</span>
        <span class="lbl">Sueldo Base Período</span>
      </div>
      <div class="summary-item">
        <span class="num num-rose">- ${escapeHtml(formatCurrency(totalDescuentoGlobal))}</span>
        <span class="lbl">Descuentos (${totalFaltasGlobal} ${totalFaltasGlobal === 1 ? 'falta' : 'faltas'})</span>
      </div>
      <div class="summary-item highlight">
        <span class="num num-sage">${escapeHtml(formatCurrency(totalNetoGlobal))}</span>
        <span class="lbl">Neto Total a Dispersar</span>
      </div>
    </section>

    ${seccionesHtml}

    <div class="grand-total-bar">
      <div>
        <div class="gt-label">Total Neto General de Nómina a Dispersar</div>
        <div class="gt-sub">Base: Sueldo Quincenal ÷ 15 días · Descansos, festivos y vacaciones aprobadas pagados al 100%</div>
      </div>
      <div class="gt-amount">${escapeHtml(formatCurrency(totalNetoGlobal))}</div>
    </div>

    <footer class="doc-footer">
      <div class="signature-box">
        <div class="signature-line"></div>
        <strong>Elaboró Recursos Humanos</strong>
      </div>
      <div class="signature-box">
        <div class="signature-line"></div>
        <strong>Autorizó Dirección / Administración</strong>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

function generarReciboNominaIndividual({ emp, periodo }) {
  const fechaEmision = new Date().toLocaleString('es-MX', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const horario = formatearHorarioTurno(emp.turno_hora_inicio, emp.turno_hora_fin);

  const getPillClassByTipo = (tipo) => {
    switch (tipo) {
      case 'puntual':
        return 'pill-sage';
      case 'retardo':
      case 'permiso':
        return 'pill-amber';
      case 'falta':
        return 'pill-rose';
      case 'descanso':
      case 'vacaciones':
      case 'festivo':
      case 'cumpleanos':
        return 'pill-blue';
      default:
        return 'pill-neutral';
    }
  };

  const filasDias = (emp.dias || [])
    .map((dia, idx) => {
      const condiciones =
        dia.condiciones && dia.condiciones.length > 0
          ? dia.condiciones
          : [{ tipo: 'futuro', label: 'Sin registro' }];

      const badgesHtml = condiciones
        .map(
          (c) =>
            `<span class="status-badge ${getPillClassByTipo(c.tipo)}">${escapeHtml(
              c.label || c.tipo
            )}</span>`
        )
        .join(' ');

      const esFalta = condiciones.some((c) => c.tipo === 'falta');

      return `
        <tr>
          <td class="col-num">${idx + 1}</td>
          <td class="col-fecha">${escapeHtml(formatearFecha(dia.fecha))}</td>
          <td class="col-dia">${escapeHtml(dia.dia_semana || '')}</td>
          <td>${badgesHtml}</td>
          <td class="col-hora">${escapeHtml(formatearHoraAmPm(dia.hora_entrada) || '--:--')}</td>
          <td class="col-hora">${escapeHtml(formatearHoraAmPm(dia.hora_salida) || '--:--')}</td>
          <td class="col-money ${esFalta ? 'txt-rose' : 'txt-muted'}">
            ${esFalta ? `- ${escapeHtml(formatCurrency(emp.salario_diario))}` : '—'}
          </td>
        </tr>
      `;
    })
    .join('');

  const totalPercepciones = round2(
    emp.salario_base + (emp.ajuste_manual > 0 ? emp.ajuste_manual : 0)
  );
  const totalDeducciones = round2(
    emp.descuento + (emp.ajuste_manual < 0 ? Math.abs(emp.ajuste_manual) : 0)
  );

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>&nbsp;</title>
  <style>
    @page {
      size: letter portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      width: 100%;
      margin: 0;
      padding: 0;
    }
    body {
      padding: 6mm 6mm;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #2c3e50;
      background: #ffffff;
      font-size: 10.5px;
      line-height: 1.38;
    }
    .doc-container {
      width: 100%;
      max-width: 100%;
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      background: #f4f7fa;
      color: #2c3e50;
      padding: 11px 15px;
      border-radius: 10px;
      border: 1px solid #dce4ec;
      border-bottom: 2px solid #8fa4b8;
      margin-bottom: 10px;
    }
    .brand-block {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .brand-logo {
      height: 40px;
      width: auto;
      object-fit: contain;
      display: block;
    }
    .brand-divider {
      width: 1px;
      height: 32px;
      background: #cfd9e3;
    }
    .doc-title-block h1 {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: #2b3d4f;
    }
    .doc-title-block p {
      margin: 2px 0 0;
      font-size: 10px;
      color: #64748b;
    }
    .doc-meta {
      text-align: right;
      font-size: 9.5px;
      color: #526375;
      line-height: 1.42;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .doc-meta strong {
      color: #3b536b;
      font-weight: 600;
    }

    .emp-profile-card {
      display: grid;
      grid-template-columns: 1.8fr 1.1fr 1fr 1fr 1fr 1fr;
      gap: 8px;
      background: #f8fafc;
      border: 1px solid #dce4ec;
      border-left: 3px solid #758da3;
      border-radius: 8px;
      padding: 8px 12px;
      margin-bottom: 10px;
    }
    .profile-field .field-label {
      display: block;
      font-size: 8px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
    }
    .profile-field .field-value {
      display: block;
      margin-top: 2px;
      font-size: 10.5px;
      font-weight: 600;
      color: #1e293b;
    }
    .profile-field .field-mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 10px;
    }

    .pay-breakdown-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 10px;
    }
    .pay-card {
      border: 1px solid #dce4ec;
      border-radius: 8px;
      background: #ffffff;
      overflow: hidden;
    }
    .pay-card-header {
      background: #eef3f7;
      padding: 6px 12px;
      font-size: 9px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #334155;
      border-bottom: 1px solid #dce4ec;
    }
    .pay-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 12px;
      border-bottom: 1px solid #f1f5f9;
      font-size: 10px;
    }
    .pay-row:last-child {
      border-bottom: none;
    }
    .pay-row.total-row {
      background: #f8fafc;
      font-weight: 700;
      border-top: 1px solid #dce4ec;
    }
    .pay-amount {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-weight: 600;
    }

    .neto-banner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #eff6f2;
      border: 1px solid #c5ddd0;
      border-left: 4px solid #487860;
      border-radius: 8px;
      padding: 8px 14px;
      margin-bottom: 10px;
    }
    .neto-banner .nb-title {
      font-size: 10.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #2d4f3e;
    }
    .neto-banner .nb-sub {
      font-size: 9px;
      color: #527060;
      margin-top: 1px;
    }
    .neto-banner .nb-val {
      font-size: 15.5px;
      font-weight: 800;
      color: #234735;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }

    .branch-section {
      margin-bottom: 12px;
    }
    .branch-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #eef3f7;
      border: 1px solid #dce4ec;
      border-left: 3px solid #758da3;
      padding: 5px 12px;
      border-radius: 6px 6px 0 0;
    }
    .branch-banner h2 {
      margin: 0;
      font-size: 10.5px;
      font-weight: 700;
      color: #2b3d4f;
    }
    .branch-count {
      font-size: 9px;
      font-weight: 600;
      color: #5c7085;
    }
    .summary-table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #dce4ec;
      border-top: none;
      font-size: 9.5px;
      background: #ffffff;
    }
    .summary-table th {
      background: #f6f8fb;
      color: #475569;
      font-weight: 700;
      text-transform: uppercase;
      font-size: 8px;
      letter-spacing: 0.04em;
      padding: 5px 8px;
      border-bottom: 1px solid #dce4ec;
      text-align: left;
    }
    .summary-table td {
      padding: 4.5px 8px;
      border-bottom: 1px solid #edf2f7;
      color: #334155;
      vertical-align: middle;
    }
    .summary-table tbody tr:nth-child(even) td {
      background: #fafcfe;
    }
    .col-num { width: 26px; text-align: center !important; color: #94a3b8; }
    .col-fecha { width: 82px; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-weight: 600; }
    .col-dia { width: 80px; text-transform: capitalize; color: #475569; }
    .col-hora { width: 82px; text-align: center !important; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; white-space: nowrap; }
    .col-money { width: 88px; text-align: right !important; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    .txt-rose { color: #8a434d !important; font-weight: 600; }
    .txt-blue { color: #3b5975 !important; font-weight: 600; }
    .txt-muted { color: #94a3b8 !important; }

    .status-badge {
      display: inline-block;
      padding: 1.5px 6px;
      border-radius: 4px;
      font-size: 8.5px;
      font-weight: 600;
      margin-right: 4px;
    }
    .pill-neutral { background: #f3f6f9; color: #526375; border: 1px solid #e2e8f0; }
    .pill-sage { background: #eff6f2; color: #386652; border: 1px solid #d5e6dd; }
    .pill-blue { background: #eff4f9; color: #426280; border: 1px solid #d6e2ee; }
    .pill-amber { background: #fbf6ee; color: #855d33; border: 1px solid #ebd9be; }
    .pill-rose { background: #faeff0; color: #8a434d; border: 1px solid #ebcfd3; }

    .doc-footer {
      margin-top: 18px;
      padding-top: 10px;
      border-top: 1px solid #dce4ec;
      display: flex;
      justify-content: space-around;
      align-items: flex-end;
      page-break-inside: avoid;
      font-size: 9px;
      color: #64748b;
    }
    .signature-box {
      text-align: center;
      width: 210px;
    }
    .signature-line {
      border-bottom: 1px solid #64748b;
      height: 24px;
      margin-bottom: 4px;
    }
    .signature-sub {
      display: block;
      margin-top: 2px;
      font-size: 8px;
      color: #94a3b8;
    }
  </style>
</head>
<body>
  <div class="doc-container">
    <header class="doc-header">
      <div class="brand-block">
        <img src="${LOGO_URL}" alt="UNIFAM" class="brand-logo" crossorigin="anonymous" />
        <div class="brand-divider"></div>
        <div class="doc-title-block">
          <h1>Recibo Individual de Nómina</h1>
          <p>Comprobante de percepciones, asistencias y deducciones del período</p>
        </div>
      </div>
      <div class="doc-meta">
        <div><strong>Período:</strong> ${escapeHtml(formatearFecha(periodo?.inicio))} al ${escapeHtml(
          formatearFecha(periodo?.fin)
        )}</div>
        <div><strong>Base de cálculo:</strong> ${escapeHtml(periodo?.dias_base_pago || 15)} días</div>
        <div><strong>Emisión:</strong> ${escapeHtml(fechaEmision)}</div>
      </div>
    </header>

    <section class="emp-profile-card">
      <div class="profile-field">
        <span class="field-label">Colaborador</span>
        <span class="field-value">${escapeHtml(emp.nombre_completo)}</span>
      </div>
      <div class="profile-field">
        <span class="field-label">Puesto</span>
        <span class="field-value">${escapeHtml(emp.puesto || 'Sin puesto')}</span>
      </div>
      <div class="profile-field">
        <span class="field-label">Sucursal</span>
        <span class="field-value">${escapeHtml(emp.sucursal_nombre || 'Sin sucursal')}</span>
      </div>
      <div class="profile-field">
        <span class="field-label">Horario</span>
        <span class="field-value field-mono">${escapeHtml(horario)}</span>
      </div>
      <div class="profile-field">
        <span class="field-label">Sueldo Quincenal</span>
        <span class="field-value field-mono">${escapeHtml(formatCurrency(emp.salario_quincenal))}</span>
      </div>
      <div class="profile-field">
        <span class="field-label">Sueldo Diario (÷15)</span>
        <span class="field-value field-mono">${escapeHtml(formatCurrency(emp.salario_diario))}</span>
      </div>
    </section>

    <section class="pay-breakdown-grid">
      <div class="pay-card">
        <div class="pay-card-header">Percepciones</div>
        <div class="pay-row">
          <span>Sueldo base del período (${escapeHtml(emp.dias_base_pago)} días)</span>
          <span class="pay-amount">${escapeHtml(formatCurrency(emp.salario_base))}</span>
        </div>
        ${
          emp.ajuste_manual > 0
            ? `<div class="pay-row">
                <span>Ajuste / Percepción adicional ${emp.nota_ajuste ? `(${escapeHtml(emp.nota_ajuste)})` : ''}</span>
                <span class="pay-amount txt-blue">+ ${escapeHtml(formatCurrency(emp.ajuste_manual))}</span>
              </div>`
            : ''
        }
        <div class="pay-row total-row">
          <span>Total Percepciones</span>
          <span class="pay-amount">${escapeHtml(formatCurrency(totalPercepciones))}</span>
        </div>
      </div>

      <div class="pay-card">
        <div class="pay-card-header">Deducciones</div>
        <div class="pay-row">
          <span>Faltas injustificadas (${emp.faltas} × ${escapeHtml(formatCurrency(emp.salario_diario))})</span>
          <span class="pay-amount ${emp.descuento > 0 ? 'txt-rose' : 'txt-muted'}">
            ${emp.descuento > 0 ? `- ${escapeHtml(formatCurrency(emp.descuento))}` : formatCurrency(0)}
          </span>
        </div>
        <div class="pay-row">
          <span>Retardos registrados (${emp.retardos}) · Descansos/Festivos (${emp.dias_justificados})</span>
          <span class="pay-amount txt-muted">${formatCurrency(0)}</span>
        </div>
        ${
          emp.ajuste_manual < 0
            ? `<div class="pay-row">
                <span>Deducción adicional ${emp.nota_ajuste ? `(${escapeHtml(emp.nota_ajuste)})` : ''}</span>
                <span class="pay-amount txt-rose">- ${escapeHtml(formatCurrency(Math.abs(emp.ajuste_manual)))}</span>
              </div>`
            : ''
        }
        <div class="pay-row total-row">
          <span>Total Deducciones</span>
          <span class="pay-amount ${totalDeducciones > 0 ? 'txt-rose' : ''}">
            ${totalDeducciones > 0 ? `- ${escapeHtml(formatCurrency(totalDeducciones))}` : formatCurrency(0)}
          </span>
        </div>
      </div>
    </section>

    <div class="neto-banner">
      <div>
        <div class="nb-title">Neto Total a Pagar al Colaborador</div>
        <div class="nb-sub">Días trabajados: ${emp.dias_trabajados} · Descansos/Festivos/Vacaciones: ${emp.dias_justificados} · Retardos: ${emp.retardos} · Faltas: ${emp.faltas}</div>
      </div>
      <div class="nb-val">${escapeHtml(formatCurrency(emp.salario_neto))}</div>
    </div>

    <div class="branch-section">
      <div class="branch-banner">
        <h2>Desglose diario de asistencia del período</h2>
        <span class="branch-count">${(emp.dias || []).length} días en el período</span>
      </div>
      <table class="summary-table">
        <thead>
          <tr>
            <th class="col-num">#</th>
            <th class="col-fecha">Fecha</th>
            <th class="col-dia">Día</th>
            <th>Estatus / Incidencia</th>
            <th class="col-hora">Entrada</th>
            <th class="col-hora">Salida</th>
            <th class="col-money">Impacto</th>
          </tr>
        </thead>
        <tbody>
          ${filasDias}
        </tbody>
      </table>
    </div>

    <footer class="doc-footer">
      <div class="signature-box">
        <div class="signature-line"></div>
        <strong>Firma de Conformidad del Colaborador</strong>
        <span class="signature-sub">${escapeHtml(emp.nombre_completo)}</span>
      </div>
      <div class="signature-box">
        <div class="signature-line"></div>
        <strong>Autorizó Recursos Humanos</strong>
        <span class="signature-sub">UNIFAM · Control de Nómina</span>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function AdminNomina() {
  const { mostrarAlerta } = useAlert();

  const [tipo, setTipo] = useState('quincenal');
  const [fecha, setFecha] = useState(getToday);
  const [fechaInicioCustom, setFechaInicioCustom] = useState(getMonthStart);
  const [fechaFinCustom, setFechaFinCustom] = useState(getToday);
  const [sucursalFiltro, setSucursalFiltro] = useState('');
  const [busquedaNombre, setBusquedaNombre] = useState('');
  const [sucursales, setSucursales] = useState([]);

  // Ajustes manuales opcionales por empleado en la sesión { [empleado_id]: { ajusteMonto: number, nota: string } }
  const [ajustesEmpleados, setAjustesEmpleados] = useState({});

  const [nominaBase, setNominaBase] = useState([]);
  const [empleadosSinPuesto, setEmpleadosSinPuesto] = useState([]);
  const [periodo, setPeriodo] = useState(null);
  const [empleadoModalId, setEmpleadoModalId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [imprimiendo, setImprimiendo] = useState(false);

  useEffect(() => {
    api
      .get('/sucursales')
      .then((res) => {
        setSucursales(res.data.filter((s) => s.activo !== false));
      })
      .catch((error) => {
        console.error('Error al cargar sucursales:', error);
      });
  }, []);

  const calcularNomina = useCallback(async () => {
    if (tipo === 'personalizado' && fechaInicioCustom > fechaFinCustom) {
      mostrarAlerta('La fecha inicial no puede ser mayor que la fecha final.', 'warning');
      return;
    }

    setCargando(true);
    try {
      const params = new URLSearchParams({
        tipo,
        fecha,
      });
      if (tipo === 'personalizado') {
        params.set('fecha_inicio', fechaInicioCustom);
        params.set('fecha_fin', fechaFinCustom);
      }
      if (sucursalFiltro) {
        params.set('sucursal_id', sucursalFiltro);
      }

      const { data } = await api.get(`/nomina/calcular?${params.toString()}`);
      setNominaBase(Array.isArray(data.nomina) ? data.nomina : []);
      setEmpleadosSinPuesto(
        Array.isArray(data.empleados_sin_puesto) ? data.empleados_sin_puesto : []
      );
      setPeriodo(data.periodo || null);
    } catch (error) {
      console.error('Error al calcular la nómina:', error);
      mostrarAlerta('No se pudo calcular la nómina del período seleccionado.', 'error');
    } finally {
      setCargando(false);
    }
  }, [tipo, fecha, fechaInicioCustom, fechaFinCustom, sucursalFiltro, mostrarAlerta]);

  useEffect(() => {
    calcularNomina();
  }, [calcularNomina]);

  // Recalcula en tiempo real al aplicar ajustes individuales
  const nominaCalculada = useMemo(() => {
    return nominaBase.map((emp) => {
      const ajuste = ajustesEmpleados[emp.empleado_id] || {};
      const ajusteManual = round2(Number(ajuste.ajusteMonto) || 0);
      const salarioNeto = round2(
        Math.max(0, emp.salario_base - emp.descuento + ajusteManual)
      );

      return {
        ...emp,
        ajuste_manual: ajusteManual,
        nota_ajuste: ajuste.nota || '',
        salario_neto: salarioNeto,
      };
    });
  }, [nominaBase, ajustesEmpleados]);

  const nominaFiltrada = useMemo(() => {
    const query = busquedaNombre.trim().toLowerCase();
    if (!query) return nominaCalculada;
    return nominaCalculada.filter(
      (emp) =>
        (emp.nombre_completo || '').toLowerCase().includes(query) ||
        (emp.puesto || '').toLowerCase().includes(query)
    );
  }, [nominaCalculada, busquedaNombre]);

  const resumenTotales = useMemo(() => {
    return nominaFiltrada.reduce(
      (acc, emp) => {
        acc.sueldoBase = round2(acc.sueldoBase + emp.salario_base);
        acc.descuentos = round2(acc.descuentos + emp.descuento);
        acc.ajustes = round2(acc.ajustes + (emp.ajuste_manual || 0));
        acc.neto = round2(acc.neto + emp.salario_neto);
        acc.faltas += Number(emp.faltas || 0);
        acc.retardos += Number(emp.retardos || 0);
        return acc;
      },
      {
        sueldoBase: 0,
        descuentos: 0,
        ajustes: 0,
        neto: 0,
        faltas: 0,
        retardos: 0,
      }
    );
  }, [nominaFiltrada]);

  const empleadoModal = useMemo(
    () => nominaCalculada.find((e) => e.empleado_id === empleadoModalId) || null,
    [nominaCalculada, empleadoModalId]
  );

  const seleccionarAtajoPeriodo = (atajo) => {
    const hoy = new Date();
    if (atajo === '1ra_quincena') {
      setTipo('quincenal');
      setFecha(toLocalISODate(new Date(hoy.getFullYear(), hoy.getMonth(), 10)));
    } else if (atajo === '2da_quincena') {
      setTipo('quincenal');
      setFecha(toLocalISODate(new Date(hoy.getFullYear(), hoy.getMonth(), 20)));
    } else if (atajo === 'quincena_anterior') {
      setTipo('quincenal');
      if (hoy.getDate() <= 15) {
        const mesAnterior = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 20);
        setFecha(toLocalISODate(mesAnterior));
      } else {
        setFecha(toLocalISODate(new Date(hoy.getFullYear(), hoy.getMonth(), 10)));
      }
    } else if (atajo === 'semana_actual') {
      setTipo('semanal');
      setFecha(getToday());
    } else if (atajo === 'mes_actual') {
      setTipo('mensual');
      setFecha(getToday());
    }
  };

  const actualizarAjusteEmpleado = (empleadoId, cambios) => {
    setAjustesEmpleados((prev) => ({
      ...prev,
      [empleadoId]: {
        ...(prev[empleadoId] || { ajusteMonto: '', nota: '' }),
        ...cambios,
      },
    }));
  };

  const lanzarImpresionIframe = (html) => {
    setImprimiendo(true);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(html);
    doc.close();

    const ejecutarImpresion = () => {
      const tituloOriginal = document.title;
      try {
        document.title = ' ';
        iframe.contentWindow.focus();
        iframe.contentWindow.print();
      } finally {
        document.title = tituloOriginal;
        setImprimiendo(false);
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 1500);
      }
    };

    const img = doc.querySelector('img.brand-logo');
    if (img && !img.complete) {
      img.onload = () => setTimeout(ejecutarImpresion, 150);
      img.onerror = () => setTimeout(ejecutarImpresion, 150);
    } else {
      setTimeout(ejecutarImpresion, 200);
    }
  };

  const imprimirNominaGeneral = () => {
    if (nominaFiltrada.length === 0) return;

    const sucursalNombre = !sucursalFiltro
      ? 'Todas las sucursales'
      : sucursales.find((s) => String(s.id) === String(sucursalFiltro))?.nombre ||
        'Sucursal seleccionada';

    const html = generarDocumentoNominaGeneral({
      empleados: nominaFiltrada,
      periodo,
      sucursalNombre,
      busquedaNombre: busquedaNombre.trim(),
    });

    lanzarImpresionIframe(html);
  };

  const imprimirReciboIndividual = (emp) => {
    if (!emp) return;

    const html = generarReciboNominaIndividual({
      emp,
      periodo,
    });

    lanzarImpresionIframe(html);
  };

  return (
    <div className="relative min-h-full text-[#F3FAFA]">
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        {/* Encabezado */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#F3FAFA] drop-shadow-[0_2px_10px_rgba(14,58,66,0.28)] sm:text-4xl">
              Nómina
            </h1>
            <p className="mt-1 text-sm text-[#F3FAFA]/80">
              Cálculo basado en sueldo quincenal (÷ 15 días), asistencia real, días festivos, descansos y ausencias aprobadas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={calcularNomina}
              disabled={cargando}
              className="apple-glass-pill inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-medium text-[#F3FAFA] disabled:opacity-50"
            >
              <RefreshCw size={16} className={cargando ? 'animate-spin text-[#85CED1]' : ''} />
              <span>Actualizar</span>
            </button>

            {nominaFiltrada.length > 0 && (
              <button
                type="button"
                onClick={imprimirNominaGeneral}
                disabled={imprimiendo || cargando}
                className="apple-glass-primary inline-flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-[#F3FAFA] disabled:opacity-50 sm:flex-initial"
              >
                <Printer size={18} />
                <span>{imprimiendo ? 'Generando...' : 'Imprimir nómina'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Panel de Configuración y Filtros Liquid Glass */}
        <div className="apple-glass-panel rounded-3xl p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            {/* Buscador */}
            <div className="md:col-span-3">
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                Buscar colaborador
              </label>
              <div className="relative">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#F3FAFA]/70"
                />
                <input
                  type="text"
                  value={busquedaNombre}
                  onChange={(e) => setBusquedaNombre(e.target.value)}
                  placeholder="Nombre o puesto..."
                  className="apple-glass-input w-full rounded-2xl py-2.5 pl-9 pr-8 text-sm"
                />
                {busquedaNombre && (
                  <button
                    type="button"
                    onClick={() => setBusquedaNombre('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#F3FAFA]/75 transition hover:bg-[#F3FAFA]/15 hover:text-[#F3FAFA]"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Sucursal */}
            <div className="md:col-span-3">
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                Sucursal
              </label>
              <div className="relative">
                <Building
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#F3FAFA]/70"
                />
                <select
                  value={sucursalFiltro}
                  onChange={(e) => setSucursalFiltro(e.target.value)}
                  className="apple-glass-input w-full rounded-2xl py-2.5 pl-9 pr-4 text-sm"
                >
                  <option value="">Todas las sucursales</option>
                  {sucursales.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Tipo de período */}
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                Tipo de período
              </label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                className="apple-glass-input w-full rounded-2xl px-3 py-2.5 text-sm"
              >
                <option value="quincenal">Quincenal (15 días)</option>
                <option value="semanal">Semanal (7 días)</option>
                <option value="mensual">Mensual (30 días)</option>
                <option value="personalizado">Rango libre</option>
              </select>
            </div>

            {/* Fecha de referencia o Rango personalizado */}
            {tipo !== 'personalizado' ? (
              <div className="md:col-span-4">
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                  Fecha dentro del período a calcular
                </label>
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className="apple-glass-input w-full rounded-2xl px-3 py-2.5 text-sm"
                />
              </div>
            ) : (
              <>
                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                    Desde
                  </label>
                  <input
                    type="date"
                    value={fechaInicioCustom}
                    onChange={(e) => setFechaInicioCustom(e.target.value)}
                    className="apple-glass-input w-full rounded-2xl px-3 py-2.5 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                    Hasta
                  </label>
                  <input
                    type="date"
                    value={fechaFinCustom}
                    onChange={(e) => setFechaFinCustom(e.target.value)}
                    className="apple-glass-input w-full rounded-2xl px-3 py-2.5 text-sm"
                  />
                </div>
              </>
            )}
          </div>

          {/* Segunda fila: Atajos rápidos de período */}
          <div className="mt-4 flex flex-col gap-3 border-t border-[#F3FAFA]/14 pt-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Atajos rápidos de período */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#F3FAFA]/70">
                Corte rápido:
              </span>
              <button
                type="button"
                onClick={() => seleccionarAtajoPeriodo('1ra_quincena')}
                className="apple-glass-pill rounded-full px-3 py-1 text-xs font-medium text-[#F3FAFA]"
              >
                1ra Quincena
              </button>
              <button
                type="button"
                onClick={() => seleccionarAtajoPeriodo('2da_quincena')}
                className="apple-glass-pill rounded-full px-3 py-1 text-xs font-medium text-[#F3FAFA]"
              >
                2da Quincena
              </button>
              <button
                type="button"
                onClick={() => seleccionarAtajoPeriodo('quincena_anterior')}
                className="apple-glass-pill rounded-full px-3 py-1 text-xs font-medium text-[#F3FAFA]"
              >
                Quincena anterior
              </button>
              <button
                type="button"
                onClick={() => seleccionarAtajoPeriodo('semana_actual')}
                className="apple-glass-pill rounded-full px-3 py-1 text-xs font-medium text-[#F3FAFA]"
              >
                Semana actual
              </button>
              <button
                type="button"
                onClick={() => seleccionarAtajoPeriodo('mes_actual')}
                className="apple-glass-pill rounded-full px-3 py-1 text-xs font-medium text-[#F3FAFA]"
              >
                Mes completo
              </button>
            </div>
          </div>
        </div>

        {/* Alerta de colaboradores sin puesto asignado */}
        {empleadosSinPuesto.length > 0 && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200/40 bg-amber-500/24 px-4 py-3 text-xs text-amber-50 backdrop-blur-md">
            <AlertTriangle size={17} className="mt-0.5 shrink-0 text-amber-200" />
            <div>
              <strong className="font-semibold">
                Atención: {empleadosSinPuesto.length}{' '}
                {empleadosSinPuesto.length === 1
                  ? 'colaborador activo no tiene'
                  : 'colaboradores activos no tienen'}{' '}
                un puesto con salario asignado:
              </strong>{' '}
              {empleadosSinPuesto.map((e) => e.nombre_completo).join(', ')}. Asígnales un puesto en el módulo de{' '}
              <em>Empleados</em> para incluirlos en el cálculo de nómina.
            </div>
          </div>
        )}

        {/* Tarjetas de Resumen Ejecutivo */}
        {periodo && !cargando && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="apple-glass-panel rounded-2xl p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                Período de pago
              </p>
              <p className="mt-1.5 text-base font-semibold text-[#F3FAFA]">
                {formatearFecha(periodo.inicio)} → {formatearFecha(periodo.fin)}
              </p>
              <p className="mt-1 text-xs text-[#85CED1]">
                {periodo.etiqueta} · Base {periodo.dias_base_pago} días
              </p>
            </div>

            <div className="apple-glass-panel rounded-2xl p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                Subtotal Sueldos Base
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold text-[#F3FAFA]">
                {formatCurrency(resumenTotales.sueldoBase)}
              </p>
              <p className="mt-1 text-xs text-[#F3FAFA]/75">
                {nominaFiltrada.length}{' '}
                {nominaFiltrada.length === 1 ? 'colaborador activo' : 'colaboradores activos'}
              </p>
            </div>

            <div className="apple-glass-panel rounded-2xl p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/75">
                Descuento por Faltas
              </p>
              <p className="mt-1.5 font-mono text-xl font-semibold text-rose-200">
                - {formatCurrency(resumenTotales.descuentos)}
              </p>
              <p className="mt-1 text-xs text-[#F3FAFA]/75">
                {resumenTotales.faltas}{' '}
                {resumenTotales.faltas === 1 ? 'falta injustificada' : 'faltas injustificadas'} ·{' '}
                {resumenTotales.retardos} {resumenTotales.retardos === 1 ? 'retardo' : 'retardos'}
              </p>
            </div>

            <div className="apple-glass-panel rounded-2xl border-emerald-200/40 bg-emerald-500/20 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-100">
                Total Neto a Pagar
              </p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-100">
                {formatCurrency(resumenTotales.neto)}
              </p>
              <p className="mt-1 text-xs text-emerald-50/80">
                Sueldo base − faltas ± ajustes
              </p>
            </div>
          </div>
        )}

        {/* Contenido principal */}
        {cargando ? (
          <div className="apple-glass-panel flex min-h-64 flex-col items-center justify-center rounded-3xl p-12 text-center">
            <Clock3 className="mb-3 h-10 w-10 animate-spin text-[#85CED1]" />
            <p className="text-sm tracking-wide text-[#F3FAFA]/85">
              Calculando nómina y verificando asistencias, descansos, festivos y ausencias...
            </p>
          </div>
        ) : nominaFiltrada.length === 0 ? (
          <div className="apple-glass-panel rounded-3xl px-6 py-16 text-center">
            <Users className="mx-auto mb-4 text-[#F3FAFA]/55" size={34} />
            <p className="font-medium text-[#F3FAFA]">
              No se encontraron colaboradores para calcular la nómina
            </p>
            <p className="mt-1 text-sm text-[#F3FAFA]/75">
              Verifica que los colaboradores estén activos, tengan un puesto asignado o ajusta los filtros de búsqueda.
            </p>
          </div>
        ) : (
          <>
            {/* Vista Móvil (Tarjetas) */}
            <div className="grid gap-3 md:hidden">
              {nominaFiltrada.map((emp) => (
                <article
                  key={emp.empleado_id}
                  className="apple-glass-panel rounded-2xl p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold text-[#F3FAFA]">{emp.nombre_completo}</h2>
                      <p className="mt-0.5 text-xs text-[#F3FAFA]/75">
                        {emp.puesto} · Diario: {formatCurrency(emp.salario_diario)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#85CED1]/40 bg-[#17717F]/35 px-2.5 py-1 text-[11px] font-medium text-[#F3FAFA]">
                      {emp.sucursal_nombre}
                    </span>
                  </div>

                  <dl className="mt-3 grid grid-cols-4 gap-1.5 text-center text-xs">
                    <div className="rounded-xl border border-[#F3FAFA]/14 bg-[#0E3A42]/24 py-2">
                      <dt className="text-[9px] uppercase text-[#F3FAFA]/70">Trab.</dt>
                      <dd className="mt-0.5 font-semibold text-emerald-200">
                        {emp.dias_trabajados}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-[#F3FAFA]/14 bg-[#0E3A42]/24 py-2">
                      <dt className="text-[9px] uppercase text-[#F3FAFA]/70">Justif.</dt>
                      <dd className="mt-0.5 font-semibold text-sky-200">
                        {emp.dias_justificados}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-[#F3FAFA]/14 bg-[#0E3A42]/24 py-2">
                      <dt className="text-[9px] uppercase text-[#F3FAFA]/70">Retardos</dt>
                      <dd className="mt-0.5 font-semibold text-amber-200">{emp.retardos}</dd>
                    </div>
                    <div className="rounded-xl border border-[#F3FAFA]/14 bg-[#0E3A42]/24 py-2">
                      <dt className="text-[9px] uppercase text-[#F3FAFA]/70">Faltas</dt>
                      <dd className="mt-0.5 font-semibold text-rose-200">{emp.faltas}</dd>
                    </div>
                  </dl>

                  <div className="mt-3 space-y-1.5 border-y border-[#F3FAFA]/14 py-2.5 text-xs">
                    <div className="flex justify-between text-[#F3FAFA]/85">
                      <span>Sueldo del período ({emp.dias_base_pago}d):</span>
                      <span className="font-mono">{formatCurrency(emp.salario_base)}</span>
                    </div>
                    <div className="flex justify-between text-rose-200">
                      <span>Descuento por faltas ({emp.faltas}):</span>
                      <span className="font-mono">- {formatCurrency(emp.descuento)}</span>
                    </div>
                    {emp.ajuste_manual !== 0 && (
                      <div className="flex justify-between text-[#85CED1]">
                        <span>Ajuste manual:</span>
                        <span className="font-mono">
                          {emp.ajuste_manual > 0 ? '+' : '-'} {formatCurrency(Math.abs(emp.ajuste_manual))}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1 text-sm font-semibold text-emerald-200">
                      <span>Neto a pagar:</span>
                      <span className="font-mono">{formatCurrency(emp.salario_neto)}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => imprimirReciboIndividual(emp)}
                      disabled={imprimiendo}
                      title="Imprimir recibo individual"
                      className="apple-glass-pill inline-flex h-10 w-10 items-center justify-center rounded-full text-[#F3FAFA] disabled:opacity-50"
                    >
                      <Printer size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmpleadoModalId(emp.empleado_id)}
                      className="apple-glass-primary inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium text-[#F3FAFA]"
                    >
                      <Eye size={16} />
                      <span>Desglose</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>

            {/* Vista Escritorio (Tabla) */}
            <div className="apple-glass-panel hidden overflow-hidden rounded-3xl md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-250 border-collapse">
                  <thead>
                    <tr className="border-b border-[#F3FAFA]/18 bg-[#0E3A42]/18">
                      <th className="px-5 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Colaborador / Puesto
                      </th>
                      <th className="px-4 py-4 text-left text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Sucursal
                      </th>
                      <th className="px-4 py-4 text-right text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Sueldo Qna / Diario
                      </th>
                      <th className="px-3 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Trab.
                      </th>
                      <th className="px-3 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Desc./Just.
                      </th>
                      <th className="px-3 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Ret.
                      </th>
                      <th className="px-3 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Faltas
                      </th>
                      <th className="px-4 py-4 text-right text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Sueldo Período
                      </th>
                      <th className="px-4 py-4 text-right text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Descuento
                      </th>
                      <th className="px-4 py-4 text-right text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Ajuste
                      </th>
                      <th className="px-4 py-4 text-right text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Salario Neto
                      </th>
                      <th className="px-5 py-4 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F3FAFA]/80">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {nominaFiltrada.map((emp) => (
                      <tr
                        key={emp.empleado_id}
                        className="border-b border-[#F3FAFA]/12 transition hover:bg-[#F3FAFA]/8"
                      >
                        <td className="px-5 py-4">
                          <div className="font-medium text-[#F3FAFA]">{emp.nombre_completo}</div>
                          <div className="text-xs text-[#F3FAFA]/75">{emp.puesto}</div>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-block rounded-full border border-[#85CED1]/40 bg-[#17717F]/35 px-3 py-1 text-xs font-medium text-[#F3FAFA]">
                            {emp.sucursal_nombre}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-xs">
                          <div className="text-[#F3FAFA]">
                            {formatCurrency(emp.salario_quincenal)}{' '}
                            <span className="text-[10px] text-[#F3FAFA]/65">/qna</span>
                          </div>
                          <div className="text-[#F3FAFA]/75">
                            {formatCurrency(emp.salario_diario)}{' '}
                            <span className="text-[10px] text-[#F3FAFA]/65">/día</span>
                          </div>
                        </td>
                        <td className="px-3 py-4 text-center">
                          <span className="inline-flex min-w-7 items-center justify-center rounded-full border border-emerald-200/35 bg-emerald-500/22 px-2 py-0.5 text-xs font-semibold text-emerald-100">
                            {emp.dias_trabajados}
                          </span>
                        </td>
                        <td className="px-3 py-4 text-center">
                          <span
                            title={`Descansos: ${emp.dias_descanso} · Festivos: ${emp.dias_festivos} · Vacaciones: ${emp.dias_vacaciones} · Permisos: ${emp.dias_permiso}`}
                            className="inline-flex min-w-7 items-center justify-center rounded-full border border-sky-200/35 bg-sky-500/22 px-2 py-0.5 text-xs font-semibold text-sky-100"
                          >
                            {emp.dias_justificados}
                          </span>
                        </td>
                        <td className="px-3 py-4 text-center">
                          <span
                            className={`inline-flex min-w-7 items-center justify-center rounded-full border px-2 py-0.5 text-xs font-semibold ${
                              emp.retardos > 0
                                ? 'border-amber-200/35 bg-amber-500/24 text-amber-100'
                                : 'border-[#F3FAFA]/20 bg-[#0E3A42]/22 text-[#F3FAFA]/75'
                            }`}
                          >
                            {emp.retardos}
                          </span>
                        </td>
                        <td className="px-3 py-4 text-center">
                          <span
                            className={`inline-flex min-w-7 items-center justify-center rounded-full border px-2 py-0.5 text-xs font-semibold ${
                              emp.faltas > 0
                                ? 'border-rose-200/35 bg-rose-500/24 text-rose-100'
                                : 'border-[#F3FAFA]/20 bg-[#0E3A42]/22 text-[#F3FAFA]/75'
                            }`}
                          >
                            {emp.faltas}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-sm text-[#F3FAFA]">
                          {formatCurrency(emp.salario_base)}
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-sm">
                          {emp.descuento > 0 ? (
                            <span className="font-medium text-rose-200">
                              - {formatCurrency(emp.descuento)}
                            </span>
                          ) : (
                            <span className="text-[#F3FAFA]/55">{formatCurrency(0)}</span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-sm">
                          {emp.ajuste_manual !== 0 ? (
                            <span className={emp.ajuste_manual > 0 ? 'font-medium text-[#85CED1]' : 'font-medium text-rose-200'}>
                              {emp.ajuste_manual > 0 ? '+' : '-'} {formatCurrency(Math.abs(emp.ajuste_manual))}
                            </span>
                          ) : (
                            <span className="text-[#F3FAFA]/55">{formatCurrency(0)}</span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right font-mono text-sm font-bold text-emerald-200">
                          {formatCurrency(emp.salario_neto)}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEmpleadoModalId(emp.empleado_id)}
                              title="Ver desglose detallado y recibo"
                              className="apple-glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#F3FAFA]"
                            >
                              <Eye size={14} />
                              <span>Ver</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => imprimirReciboIndividual(emp)}
                              disabled={imprimiendo}
                              title="Imprimir recibo individual de nómina"
                              className="apple-glass-pill inline-flex h-8 w-8 items-center justify-center rounded-full text-[#F3FAFA] disabled:opacity-50"
                            >
                              <Printer size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-[#F3FAFA]/18 bg-[#0E3A42]/24 font-semibold">
                      <td colSpan={7} className="px-5 py-4 text-right text-xs uppercase tracking-wider text-[#F3FAFA]/80">
                        Totales del período ({nominaFiltrada.length} colaboradores):
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-sm text-[#F3FAFA]">
                        {formatCurrency(resumenTotales.sueldoBase)}
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-sm text-rose-200">
                        - {formatCurrency(resumenTotales.descuentos)}
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-sm text-[#85CED1]">
                        {resumenTotales.ajustes >= 0 ? '+' : '-'} {formatCurrency(Math.abs(resumenTotales.ajustes))}
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-base font-bold text-emerald-200">
                        {formatCurrency(resumenTotales.neto)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal Liquid Glass con Desglose Matemático y Bitácora Diaria del Empleado */}
      {empleadoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E3A42]/45 p-3 backdrop-blur-md sm:p-4"
          onClick={() => setEmpleadoModalId(null)}
        >
          <div
            className="apple-glass-sheet flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] sm:max-h-[calc(100dvh-2rem)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header del modal */}
            <div className="flex items-start justify-between gap-3 border-b border-[#F3FAFA]/16 px-5 pb-4 pt-5 sm:px-7 sm:pb-5 sm:pt-6">
              <div className="min-w-0">
                <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-widest text-[#85CED1]">
                  {empleadoModal.sucursal_nombre} · {formatearFecha(periodo?.inicio)} →{' '}
                  {formatearFecha(periodo?.fin)}
                </p>
                <h2 className="m-0 truncate text-lg font-semibold tracking-tight text-[#F3FAFA] sm:text-xl">
                  {empleadoModal.nombre_completo}
                </h2>
                <p className="mt-1 text-xs text-[#F3FAFA]/75">
                  {empleadoModal.puesto} · Horario:{' '}
                  <strong className="font-mono text-[#F3FAFA]">
                    {formatearHorarioTurno(
                      empleadoModal.turno_hora_inicio,
                      empleadoModal.turno_hora_fin
                    )}
                  </strong>{' '}
                  · Salario Quincenal:{' '}
                  <strong className="font-mono text-[#F3FAFA]">
                    {formatCurrency(empleadoModal.salario_quincenal)}
                  </strong>{' '}
                  · Salario Diario (÷15):{' '}
                  <strong className="font-mono text-[#85CED1]">
                    {formatCurrency(empleadoModal.salario_diario)}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEmpleadoModalId(null)}
                className="apple-glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#F3FAFA]"
              >
                <X size={16} />
              </button>
            </div>

            {/* Cuerpo scrollable */}
            <div className="custom-scrollbar flex flex-col gap-5 overflow-y-auto px-5 py-5 sm:px-7">
              {/* Tarjetas de fórmula financiera */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Percepciones */}
                <div className="rounded-2xl border border-[#F3FAFA]/18 bg-[#0E3A42]/24 p-4">
                  <div className="mb-3 flex items-center justify-between border-b border-[#F3FAFA]/14 pb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
                      Percepciones
                    </span>
                    <DollarSign size={15} className="text-emerald-200" />
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-[#F3FAFA]/85">
                      <span>Sueldo del período ({empleadoModal.dias_base_pago} días base):</span>
                      <span className="font-mono font-medium text-[#F3FAFA]">
                        {formatCurrency(empleadoModal.salario_base)}
                      </span>
                    </div>
                    {empleadoModal.ajuste_manual > 0 && (
                      <div className="flex justify-between text-[#F3FAFA]/85">
                        <span>Percepción adicional:</span>
                        <span className="font-mono font-medium text-[#85CED1]">
                          + {formatCurrency(empleadoModal.ajuste_manual)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Deducciones */}
                <div className="rounded-2xl border border-[#F3FAFA]/18 bg-[#0E3A42]/24 p-4">
                  <div className="mb-3 flex items-center justify-between border-b border-[#F3FAFA]/14 pb-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-200">
                      Deducciones e Incidencias
                    </span>
                    <MinusCircle size={15} className="text-rose-200" />
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between text-[#F3FAFA]/85">
                      <span>
                        Faltas injustificadas ({empleadoModal.faltas} ×{' '}
                        {formatCurrency(empleadoModal.salario_diario)}):
                      </span>
                      <span className="font-mono font-medium text-rose-200">
                        - {formatCurrency(empleadoModal.descuento)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#F3FAFA]/85">
                      <span>
                        Descansos ({empleadoModal.dias_descanso}), Festivos (
                        {empleadoModal.dias_festivos}), Vac./Perm. (
                        {empleadoModal.dias_vacaciones + empleadoModal.dias_permiso}):
                      </span>
                      <span className="font-mono text-emerald-200">Pagados 100%</span>
                    </div>
                    <p className="text-[11px] text-[#F3FAFA]/65">
                      Retardos en el período: {empleadoModal.retardos} (no descuentan salario base)
                    </p>
                  </div>
                </div>
              </div>

              {/* Ajuste manual opcional para este colaborador */}
              <div className="rounded-2xl border border-[#F3FAFA]/18 bg-[#0E3A42]/20 p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-medium text-[#F3FAFA]">
                  <SlidersHorizontal size={14} className="text-[#85CED1]" />
                  <span>Ajustes individuales para este recibo (opcional)</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#F3FAFA]/75">
                      Percepción / Deducción extra ($ MXN)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Ej. 200 o -150"
                      value={ajustesEmpleados[empleadoModal.empleado_id]?.ajusteMonto ?? ''}
                      onChange={(e) =>
                        actualizarAjusteEmpleado(empleadoModal.empleado_id, {
                          ajusteMonto: e.target.value,
                        })
                      }
                      className="apple-glass-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[#F3FAFA]/75">
                      Concepto / Nota
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Día extra, préstamo..."
                      value={ajustesEmpleados[empleadoModal.empleado_id]?.nota ?? ''}
                      onChange={(e) =>
                        actualizarAjusteEmpleado(empleadoModal.empleado_id, {
                          nota: e.target.value,
                        })
                      }
                      className="apple-glass-input w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Banner de Salario Neto del Empleado */}
              <div className="flex items-center justify-between rounded-2xl border border-emerald-200/40 bg-emerald-500/20 px-5 py-3.5">
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-widest text-emerald-100">
                    Total Neto a Pagar
                  </span>
                  <span className="text-xs text-[#F3FAFA]/90">
                    {formatCurrency(empleadoModal.salario_base)} (base) −{' '}
                    {formatCurrency(empleadoModal.descuento)} (faltas)
                    {empleadoModal.ajuste_manual !== 0
                      ? ` ${empleadoModal.ajuste_manual > 0 ? '+' : '-'} ${formatCurrency(
                          Math.abs(empleadoModal.ajuste_manual)
                        )} (ajuste)`
                      : ''}
                  </span>
                </div>
                <span className="font-mono text-2xl font-bold text-emerald-100">
                  {formatCurrency(empleadoModal.salario_neto)}
                </span>
              </div>

              {/* Bitácora diaria del período */}
              <div>
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#F3FAFA]/80">
                  Bitácora diaria evaluada ({empleadoModal.dias?.length || 0} días)
                </h3>
                <div className="space-y-2">
                  {empleadoModal.dias?.map((dia) => {
                    const condicionPrincipal = dia.condiciones?.[0];
                    const config = CONDICIONES[condicionPrincipal?.tipo] || CONDICIONES.futuro;
                    const esFalta = dia.condiciones?.some((c) => c.tipo === 'falta');

                    return (
                      <div
                        key={dia.fecha}
                        className="flex flex-col justify-between gap-2 rounded-2xl border border-[#F3FAFA]/16 bg-[#0E3A42]/22 px-3.5 py-2.5 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-11 shrink-0 rounded-xl border border-[#F3FAFA]/20 bg-[#F3FAFA]/10 py-1 text-center">
                            <strong className="block text-sm leading-none text-[#F3FAFA]">
                              {dia.dia_num}
                            </strong>
                            <span className="mt-0.5 block text-[10px] uppercase text-[#F3FAFA]/75">
                              {dia.dia_semana?.slice(0, 3)}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {dia.condiciones?.map((item, idx) => {
                              const itemCfg = CONDICIONES[item.tipo] || config;
                              const ItemIcon = itemCfg.icon;
                              return (
                                <span
                                  key={`${item.tipo}-${idx}`}
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${itemCfg.color}`}
                                >
                                  {ItemIcon && <ItemIcon size={12} />}
                                  {item.label}
                                  {item.motivo ? ` (${item.motivo})` : ''}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-2.5 text-xs">
                          <span className="rounded-full border border-[#F3FAFA]/20 bg-[#0E3A42]/28 px-2.5 py-1 font-mono text-[#F3FAFA]">
                            {formatearHoraAmPm(dia.hora_entrada) || '--:--'} →{' '}
                            {formatearHoraAmPm(dia.hora_salida) || '--:--'}
                          </span>
                          {esFalta && (
                            <span className="rounded-full border border-rose-200/35 bg-rose-500/24 px-2.5 py-1 font-mono text-xs font-semibold text-rose-100">
                              - {formatCurrency(empleadoModal.salario_diario)}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer del modal */}
            <div className="flex gap-3 border-t border-[#F3FAFA]/16 px-5 pb-5 pt-4 sm:px-7 sm:pb-6">
              <button
                type="button"
                onClick={() => setEmpleadoModalId(null)}
                className="apple-glass-pill w-full rounded-full py-2.5 text-sm font-medium text-[#F3FAFA]"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => imprimirReciboIndividual(empleadoModal)}
                disabled={imprimiendo}
                className="apple-glass-primary inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-semibold text-[#F3FAFA] disabled:opacity-50"
              >
                <Printer size={16} />
                <span>{imprimiendo ? 'Generando...' : 'Imprimir recibo de nómina'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
