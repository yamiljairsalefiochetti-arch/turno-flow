#!/usr/bin/env node

/**
 * Script de prueba de concurrencia para reserva de turnos (Stress Booking)
 * Dispara 10 peticiones POST simultáneas (Promise.all) sobre el mismo slot libre.
 *
 * Objetivo:
 * - Exactamente 1 respuesta 201 Created (turno reservado exitosamente).
 * - Exactamente 9 respuestas 409 Conflict (anti-sobreturno / bloqueo por concurrencia).
 * - 0 respuestas 500 o errores no controlados de base de datos.
 */

const BASE_URL = process.env.API_URL || 'http://localhost:3001/api';
const SLUG = process.env.SLUG || 'barberia-el-bigote';
const CONCURRENCY_COUNT = 10;

// Utilidad para formatear fechas a YYYY-MM-DD en el timezone del comercio
function getFormattedDate(date, timezone = 'America/Argentina/Buenos_Aires') {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(date); // Retorna YYYY-MM-DD
}

async function runStressTest() {
  console.log('='.repeat(70));
  console.log('⚡ TEST DE CONCURRENCIA - TURNOFLOW STRESS BOOKING');
  console.log('='.repeat(70));
  console.log(`📡 URL Base API: ${BASE_URL}`);
  console.log(`🏪 Comercio Slug: ${SLUG}`);
  console.log(`🚀 Concurrencia:  ${CONCURRENCY_COUNT} peticiones simultáneas (Promise.all)`);
  console.log('-'.repeat(70));

  // 1. Verificar que el servidor local esté activo
  try {
    const healthRes = await fetch(`${BASE_URL}/health`);
    if (!healthRes.ok) {
      throw new Error(`Health check respondió status ${healthRes.status}`);
    }
    const health = await healthRes.json();
    console.log(`✅ Servidor local en línea: ${health.service} (${health.status})`);
  } catch (err) {
    console.error(`❌ ERROR: No se puede conectar al servidor en ${BASE_URL}.`);
    console.error(`   Asegúrate de que el servidor esté corriendo (npm run dev / npm start).`);
    console.error(`   Detalle: ${err.message}`);
    process.exit(1);
  }

  // 2. Obtener datos del comercio y sus servicios
  let business;
  try {
    const bRes = await fetch(`${BASE_URL}/b/${SLUG}`);
    if (!bRes.ok) {
      throw new Error(`Error al obtener comercio '${SLUG}': Status ${bRes.status}`);
    }
    business = await bRes.json();
    console.log(`🏢 Comercio encontrado: "${business.name}" (Timezone: ${business.timezone})`);
  } catch (err) {
    console.error(`❌ ERROR al obtener comercio: ${err.message}`);
    process.exit(1);
  }

  const activeServices = (business.services || []).filter(s => s.isActive);
  if (activeServices.length === 0) {
    console.error(`❌ ERROR: El comercio no tiene servicios activos configurados.`);
    process.exit(1);
  }

  const selectedService = activeServices[0];
  console.log(`✂️  Servicio seleccionado: "${selectedService.name}" (ID: ${selectedService.id}, Duración: ${selectedService.durationMinutes} min)`);

  // 3. Buscar un slot disponible real (hoy o en días siguientes)
  let targetDateStr = null;
  let targetSlot = null;

  const now = new Date();
  for (let dayOffset = 0; dayOffset <= 7; dayOffset++) {
    const testDate = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
    const dateStr = getFormattedDate(testDate, business.timezone);

    try {
      const availUrl = `${BASE_URL}/b/${SLUG}/availability?date=${dateStr}&serviceId=${selectedService.id}`;
      const availRes = await fetch(availUrl);
      if (!availRes.ok) continue;

      const availData = await availRes.json();
      if (availData.availableSlots && availData.availableSlots.length > 0) {
        targetDateStr = dateStr;
        targetSlot = availData.availableSlots[0];
        console.log(`📅 Fecha con slots libres: ${targetDateStr}`);
        console.log(`⏰ Slot libre seleccionado: ${targetSlot.time} a ${targetSlot.endTime} (UTC: ${targetSlot.startTimeUtc})`);
        break;
      }
    } catch (e) {
      // Intentar siguiente día
    }
  }

  if (!targetSlot) {
    console.error(`❌ ERROR: No se encontraron slots libres disponibles en los próximos 7 días para "${selectedService.name}".`);
    process.exit(1);
  }

  console.log('-'.repeat(70));
  console.log(`🔥 Disparando ${CONCURRENCY_COUNT} peticiones POST simultáneas para el MISMO horario...`);
  console.log('-'.repeat(70));

  const startTimeIso = targetSlot.startTimeUtc;
  const requests = Array.from({ length: CONCURRENCY_COUNT }, (_, index) => {
    const clientNumber = index + 1;
    const payload = {
      serviceId: selectedService.id,
      clientName: `Stress Client #${clientNumber}`,
      clientPhone: `+54 11 ${String(5000 + clientNumber).padStart(4, '0')}-0000`,
      clientEmail: `stress${clientNumber}@concurrency-test.com`,
      startTime: startTimeIso
    };

    return (async () => {
      const reqStart = Date.now();
      try {
        const response = await fetch(`${BASE_URL}/b/${SLUG}/appointments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const elapsedMs = Date.now() - reqStart;
        const data = await response.json().catch(() => ({}));

        return {
          id: clientNumber,
          clientName: payload.clientName,
          status: response.status,
          statusText: response.statusText,
          elapsedMs,
          ticket: data?.ticket || null,
          message: data?.error || data?.message || (response.status === 201 ? 'Reserva creada con éxito' : '')
        };
      } catch (err) {
        const elapsedMs = Date.now() - reqStart;
        return {
          id: clientNumber,
          clientName: payload.clientName,
          status: 'NETWORK_ERROR',
          statusText: err.message,
          elapsedMs,
          ticket: null,
          message: err.message
        };
      }
    })();
  });

  // Ejecutar todas las peticiones exactamente en paralelo
  const results = await Promise.all(requests);

  // 4. Mostrar reporte tabular de respuestas
  console.log('\n📊 RESULTADOS DE LAS PETICIONES:');
  console.log('ID | Status | Tiempo  | Ticket | Detalle');
  console.log('-'.repeat(70));

  let count201 = 0;
  let count409 = 0;
  let count500 = 0;
  let countOther = 0;

  for (const r of results) {
    const idStr = String(r.id).padStart(2, ' ');
    const statusStr = String(r.status).padEnd(6, ' ');
    const timeStr = `${r.elapsedMs}ms`.padStart(7, ' ');
    const ticketStr = (r.ticket || '  -  ').padEnd(6, ' ');
    const detail = r.message ? r.message.slice(0, 40) : '';

    let icon = '⚪';
    if (r.status === 201) {
      icon = '🟢';
      count201++;
    } else if (r.status === 409) {
      icon = '🟡';
      count409++;
    } else if (r.status >= 500) {
      icon = '🔴';
      count500++;
    } else {
      icon = '🟣';
      countOther++;
    }

    console.log(`${icon} #${idStr} | ${statusStr} | ${timeStr} | ${ticketStr} | ${detail}`);
  }

  console.log('-'.repeat(70));
  console.log('📈 RESUMEN ESTADÍSTICO:');
  console.log(`   - 🟢 201 Created:   ${count201} (Esperado: 1)`);
  console.log(`   - 🟡 409 Conflict:  ${count409} (Esperado: 9)`);
  if (count500 > 0) {
    console.log(`   - 🔴 500 Internal:  ${count500} (Esperado: 0)`);
  }
  if (countOther > 0) {
    console.log(`   - 🟣 Otros estados: ${countOther} (Esperado: 0)`);
  }
  console.log('='.repeat(70));

  // 5. Verificación estricta del resultado
  if (count201 === 1 && count409 === 9 && count500 === 0 && countOther === 0) {
    console.log('🎉 ¡PRUEBA EXITOSA! La protección contra race conditions funcionó a la perfección.');
    console.log('   Exactamente 1 turno fue otorgado y los otros 9 intentos fueron rechazados con 409 Conflict.');
    process.exit(0);
  } else {
    console.error('❌ ¡PRUEBA FALLIDA! La distribución de respuestas no cumple el criterio estricto.');
    if (count201 === 0) {
      console.error('   Motivo: Ninguna petición logró reservar el turno (201 = 0).');
    } else if (count201 > 1) {
      console.error(`   CRÍTICO: ¡Sobreturno detectado! Se crearon ${count201} turnos para el mismo slot.`);
    }
    if (count500 > 0) {
      console.error(`   ERROR TÉCNICO: Hubo ${count500} errores 500 o excepciones de SQLite/Prisma no manejadas.`);
    }
    process.exit(1);
  }
}

runStressTest().catch((err) => {
  console.error('Excepción no controlada durante la prueba:', err);
  process.exit(1);
});
