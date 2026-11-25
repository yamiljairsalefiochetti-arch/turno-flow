import ExcelJS from 'exceljs';
import { DateTime } from 'luxon';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { toLocalDateString, toLocalTimeString } from '../utils/time.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MAX_EXPORT_DAYS = 365;

/**
 * GET /api/b/:slug/admin/export
 * Genera un archivo .xlsx con encabezados estilizados y columnas:
 * N° Ticket, Fecha, Hora, Solicitante, Contacto/Teléfono, Servicio, Precio, Estado
 * Aislado estrictamente al business.id del slug actual (protegido por x-admin-pin).
 * Rango máximo exportable: 365 días por descarga.
 */
export async function exportAppointmentsExcel(req, res, next) {
  try {
    const business = req.business;
    const { from, to } = req.query;

    if (from && !DATE_REGEX.test(from)) {
      throw new AppError(400, 'El parámetro from debe tener formato YYYY-MM-DD');
    }
    if (to && !DATE_REGEX.test(to)) {
      throw new AppError(400, 'El parámetro to debe tener formato YYYY-MM-DD');
    }

    let resolvedFrom = from;
    let resolvedTo = to;

    if (resolvedFrom && resolvedTo) {
      const fromDt = DateTime.fromISO(resolvedFrom);
      const toDt = DateTime.fromISO(resolvedTo);
      if (!fromDt.isValid || !toDt.isValid) {
        throw new AppError(400, 'Rango de fechas inválido');
      }
      if (fromDt > toDt) {
        throw new AppError(400, 'La fecha inicial (from) no puede ser posterior a la fecha final (to)');
      }
      const diffDays = toDt.diff(fromDt, 'days').days;
      if (diffDays > MAX_EXPORT_DAYS) {
        throw new AppError(400, `El rango máximo exportable es de ${MAX_EXPORT_DAYS} días por descarga`);
      }
    } else if (resolvedFrom && !resolvedTo) {
      const fromDt = DateTime.fromISO(resolvedFrom);
      if (!fromDt.isValid) throw new AppError(400, 'Fecha from inválida');
      resolvedTo = fromDt.plus({ days: MAX_EXPORT_DAYS }).toFormat('yyyy-MM-dd');
    } else if (!resolvedFrom && resolvedTo) {
      const toDt = DateTime.fromISO(resolvedTo);
      if (!toDt.isValid) throw new AppError(400, 'Fecha to inválida');
      resolvedFrom = toDt.minus({ days: MAX_EXPORT_DAYS }).toFormat('yyyy-MM-dd');
    } else {
      const todayStr = toLocalDateString(new Date(), business.timezone);
      const todayDt = DateTime.fromISO(todayStr);
      resolvedTo = todayStr;
      resolvedFrom = todayDt.minus({ days: MAX_EXPORT_DAYS }).toFormat('yyyy-MM-dd');
    }

    const whereClause = {
      businessId: business.id,
      date: {
        gte: resolvedFrom,
        lte: resolvedTo
      }
    };

    const appointments = await prisma.appointment.findMany({
      where: whereClause,
      include: {
        service: true
      },
      orderBy: [
        { date: 'desc' },
        { startTime: 'desc' }
      ]
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'TurnoFlow';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Turnos', {
      views: [{ showGridLines: true }]
    });

    // Definición de Columnas
    sheet.columns = [
      { header: 'N° Ticket', key: 'ticket', width: 14 },
      { header: 'Fecha', key: 'date', width: 14 },
      { header: 'Hora', key: 'time', width: 12 },
      { header: 'Solicitante', key: 'clientName', width: 28 },
      { header: 'Contacto/Teléfono', key: 'clientPhone', width: 20 },
      { header: 'Servicio', key: 'serviceName', width: 30 },
      { header: 'Precio', key: 'price', width: 14 },
      { header: 'Estado', key: 'status', width: 16 }
    ];

    // Estilizar Fila de Encabezados (Alto contraste elegante en tono pizarra oscura)
    const headerRow = sheet.getRow(1);
    headerRow.height = 28;
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E293B' } // slate-800
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FF334155' } },
        bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
        left: { style: 'thin', color: { argb: 'FF334155' } },
        right: { style: 'thin', color: { argb: 'FF334155' } }
      };
    });

    const statusTranslations = {
      RESERVED: 'Reservado',
      WAITING: 'En Espera',
      IN_PROGRESS: 'En Atención',
      COMPLETED: 'Completado',
      CANCELLED: 'Cancelado',
      NO_SHOW: 'No Asistió'
    };

    // Agregar Filas de Turnos
    appointments.forEach((app, index) => {
      const timeLocal = toLocalTimeString(app.startTime, business.timezone);
      const row = sheet.addRow({
        ticket: app.queueTicket || `T-${String(index + 1).padStart(3, '0')}`,
        date: app.date,
        time: timeLocal,
        clientName: app.clientName,
        clientPhone: app.clientPhone || '—',
        serviceName: app.service.name,
        price: app.service.price || 0,
        status: statusTranslations[app.status] || app.status
      });

      row.height = 22;
      const isEven = index % 2 === 0;

      row.eachCell((cell, colNumber) => {
        cell.font = { name: 'Arial', size: 10, color: { argb: 'FF0F172A' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isEven ? 'FFFFFFFF' : 'FFF8FAFC' }
        };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
        };

        if (colNumber === 1 || colNumber === 2 || colNumber === 3 || colNumber === 8) {
          cell.alignment = { vertical: 'middle', horizontal: 'center' };
        } else if (colNumber === 7) {
          cell.alignment = { vertical: 'middle', horizontal: 'right' };
          cell.numFmt = '$ #,##0';
        } else {
          cell.alignment = { vertical: 'middle', horizontal: 'left' };
        }
      });
    });

    const dateSuffix = from && to ? `${from}_al_${to}` : (from || to || 'historico');
    const filename = `turnos-${business.slug}-${dateSuffix}.xlsx`;

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
}
