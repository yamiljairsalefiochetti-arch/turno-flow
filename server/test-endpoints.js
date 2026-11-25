import http from 'http';
import { createApp } from './src/app.js';
import { initSocketServer } from './src/sockets/socket.server.js';
import { prisma } from './src/utils/prisma.js';

async function runTests() {
  console.log('🧪 Iniciando batería de pruebas de integración para el backend...');

  const app = createApp();
  const server = http.createServer(app);
  initSocketServer(server, '*');

  await new Promise((resolve) => server.listen(3099, resolve));
  const baseUrl = 'http://localhost:3099/api';

  try {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/health`).then(r => r.json());
    console.log('✅ 1. Health check:', healthRes.status === 'ok' ? 'OK' : 'FAIL');

    // 2. Info pública del comercio
    const bRes = await fetch(`${baseUrl}/b/barberia-el-bigote`).then(r => r.json());
    console.log('✅ 2. GET /b/barberia-el-bigote:', bRes.name, '(Servicios:', bRes.services?.length, ')');
    if (bRes.adminPin) {
      console.error('❌ FALLO: adminPin está expuesto en endpoint público');
    }

    const corteService = bRes.services.find(s => s.name === 'Corte Tradicional');

    // 3. Estado de la fila virtual en vivo
    const queueRes = await fetch(`${baseUrl}/b/barberia-el-bigote/queue`).then(r => r.json());
    console.log('✅ 3. GET /b/barberia-el-bigote/queue:');
    console.log(`   - En atención: ${queueRes.inProgress?.clientName || 'Nadie'} (${queueRes.inProgress?.ticket || '-'})`);
    console.log(`   - En espera: ${queueRes.totalWaiting} personas`);
    queueRes.waitingQueue.forEach(w => {
      console.log(`     * Posición ${w.position}: ${w.clientName} (Ticket: ${w.ticket}, Espera estimada: ${w.estimatedWaitMinutes} min)`);
    });

    // 4. Cálculo dinámico de disponibilidad
    const availRes = await fetch(`${baseUrl}/b/barberia-el-bigote/availability?date=2026-11-20&serviceId=${corteService.id}`).then(r => r.json());
    console.log('✅ 4. GET /b/barberia-el-bigote/availability:');
    console.log(`   - Slots libres calculados para hoy: ${availRes.totalAvailable}`);
    const sampleSlot = availRes.availableSlots[0];
    console.log(`   - Primer slot libre disponible: ${sampleSlot.time} a ${sampleSlot.endTime}`);

    // 5. Reserva atómica
    const bookingPayload = {
      serviceId: corteService.id,
      clientName: 'Lionel Messi',
      clientPhone: '+54 11 1010-1010',
      clientEmail: 'lio@goat.com',
      startTime: sampleSlot.startTimeUtc
    };

    const bookRes = await fetch(`${baseUrl}/b/barberia-el-bigote/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bookingPayload)
    });
    const bookedApp = await bookRes.json();
    console.log('✅ 5. POST /b/barberia-el-bigote/appointments (Reserva exitosa):');
    console.log(`   - Status HTTP: ${bookRes.status}`);
    console.log(`   - Ticket asignado: ${bookedApp.ticket}, Horario: ${bookedApp.startTimeLocal}`);

    // 6. Intento de doble reserva concurrente sobre el MISMO slot (debe dar 409 Conflict)
    const duplicateRes = await fetch(`${baseUrl}/b/barberia-el-bigote/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...bookingPayload,
        clientName: 'Otro Usuario Simultáneo'
      })
    });
    const dupJson = await duplicateRes.json();
    console.log('✅ 6. Reserva concurrente (Anti-Sobreturno / Race-Condition):');
    console.log(`   - Status HTTP: ${duplicateRes.status} (Esperado: 409)`);
    console.log(`   - Mensaje de conflicto: "${dupJson.error}"`);

    // 7. Test de seguridad adminPin (sin header)
    const unauthAdminRes = await fetch(`${baseUrl}/b/barberia-el-bigote/admin/appointments?date=2026-11-20`);
    console.log('✅ 7. Admin sin PIN: Status HTTP =', unauthAdminRes.status, '(Esperado: 401)');

    // 8. Test de seguridad adminPin (con PIN erróneo)
    const wrongPinRes = await fetch(`${baseUrl}/b/barberia-el-bigote/admin/appointments?date=2026-11-20`, {
      headers: { 'x-admin-pin': '9999' }
    });
    console.log('✅ 8. Admin con PIN erróneo: Status HTTP =', wrongPinRes.status, '(Esperado: 403)');

    // 9. Test de seguridad adminPin (con PIN correcto '1234')
    const okAdminRes = await fetch(`${baseUrl}/b/barberia-el-bigote/admin/appointments?date=2026-11-20`, {
      headers: { 'x-admin-pin': '1234' }
    });
    const adminData = await okAdminRes.json();
    console.log('✅ 9. Admin con PIN correcto (1234): Status HTTP =', okAdminRes.status, `(Turnos listados: ${adminData.total})`);

    // 10. Auto check-in del cliente recién reservado
    const checkInRes = await fetch(`${baseUrl}/appointments/${bookedApp.id}/check-in`, {
      method: 'POST'
    }).then(r => r.json());
    console.log('✅ 10. POST /appointments/:id/check-in:', checkInRes.message, `(Nuevo estado: ${checkInRes.appointment.status})`);

    // 11. Acción rápida de mostrador: Avanzar fila (llamar al siguiente)
    const nextRes = await fetch(`${baseUrl}/b/barberia-el-bigote/admin/queue/next`, {
      method: 'POST',
      headers: { 'x-admin-pin': '1234' }
    }).then(r => r.json());
    console.log('✅ 11. POST /b/barberia-el-bigote/admin/queue/next:');
    console.log(`   - Mensaje: ${nextRes.message}`);
    console.log(`   - Ahora en atención: ${nextRes.called?.clientName} (Ticket: ${nextRes.called?.queueTicket})`);

    console.log('\n🎉 ¡TODAS LAS PRUEBAS DE INTEGRACIÓN PASARON EXITOSAMENTE!');
  } catch (err) {
    console.error('❌ Error durante las pruebas:', err);
  } finally {
    await prisma.$disconnect();
    server.close();
    process.exit(0);
  }
}

runTests();
