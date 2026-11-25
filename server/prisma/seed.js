import { PrismaClient } from '@prisma/client';
import { DateTime } from 'luxon';
import { hashPin } from '../src/utils/pinHash.js';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed de datos para TurnoFlow...');
  const defaultPin = '1234';
  const hashedDefaultPin = hashPin(defaultPin);

  // Limpiar datos existentes en orden inverso por relaciones
  await prisma.appointment.deleteMany();
  await prisma.service.deleteMany();
  await prisma.operatingHour.deleteMany();
  await prisma.business.deleteMany();

  // ==========================================
  // COMERCIO 1: Barbería El Bigote
  // ==========================================
  const timezone = 'America/Argentina/Buenos_Aires';
  const todayDt = DateTime.now().setZone(timezone);
  const todayStr = todayDt.toFormat('yyyy-MM-dd');

  const barberia = await prisma.business.create({
    data: {
      name: 'Barbería El Bigote - Centro',
      slug: 'barberia-el-bigote',
      email: 'contacto@barberiaelbigote.com',
      phone: '+54 11 4455-6677',
      address: 'Av. Corrientes 1234, Centro, CABA',
      groupKey: 'barberia-el-bigote',
      timezone,
      adminPin: hashedDefaultPin,
      slotIntervalMinutes: 15,
      // Horarios: Lunes a Sábado de 09:00 a 20:00 (Domingo cerrado)
      operatingHours: {
        create: [
          { dayOfWeek: 0, openTime: '09:00', closeTime: '20:00', isClosed: true }, // Domingo
          { dayOfWeek: 1, openTime: '09:00', closeTime: '20:00', isClosed: false }, // Lunes
          { dayOfWeek: 2, openTime: '09:00', closeTime: '20:00', isClosed: false }, // Martes
          { dayOfWeek: 3, openTime: '09:00', closeTime: '20:00', isClosed: false }, // Miércoles
          { dayOfWeek: 4, openTime: '09:00', closeTime: '20:00', isClosed: false }, // Jueves
          { dayOfWeek: 5, openTime: '09:00', closeTime: '20:00', isClosed: false }, // Viernes
          { dayOfWeek: 6, openTime: '09:00', closeTime: '20:00', isClosed: false }, // Sábado
        ]
      },
      services: {
        create: [
          {
            name: 'Corte Tradicional',
            description: 'Lavado, corte a tijera o máquina y peinado con cera mate.',
            durationMinutes: 30,
            price: 6000.0,
            isActive: true
          },
          {
            name: 'Perfilado y Cuidado de Barba',
            description: 'Recorte, toalla caliente, navaja tradicional y aceites esenciales.',
            durationMinutes: 20,
            price: 4000.0,
            isActive: true
          },
          {
            name: 'Servicio Completo Premium',
            description: 'Corte de cabello completo + perfilado de barba + mascarilla facial negra.',
            durationMinutes: 50,
            price: 9500.0,
            isActive: true
          }
        ]
      }
    },
    include: {
      services: true
    }
  });

  const [corte, barba, premium] = barberia.services;

  // Turnos del día para Barbería El Bigote
  const makeDate = (hourStr) => {
    return DateTime.fromFormat(`${todayStr} ${hourStr}`, 'yyyy-MM-dd HH:mm', { zone: timezone }).toJSDate();
  };

  await prisma.appointment.createMany({
    data: [
      {
        businessId: barberia.id,
        serviceId: corte.id,
        clientName: 'Santiago Giménez',
        clientPhone: '+54 11 2233 4455',
        clientEmail: 'santiago@gmail.com',
        date: todayStr,
        startTime: makeDate('09:00'),
        endTime: makeDate('09:30'),
        status: 'COMPLETED',
        queueTicket: 'T-001',
        checkInTime: makeDate('08:55')
      },
      {
        businessId: barberia.id,
        serviceId: premium.id,
        clientName: 'Rodrigo De Paul',
        clientPhone: '+54 11 3344 5566',
        clientEmail: 'rodrigo@gmail.com',
        date: todayStr,
        startTime: makeDate('10:00'),
        endTime: makeDate('10:50'),
        status: 'IN_PROGRESS',
        queueTicket: 'T-002',
        checkInTime: makeDate('09:58')
      },
      {
        businessId: barberia.id,
        serviceId: barba.id,
        clientName: 'Emiliano Martínez',
        clientPhone: '+54 11 5566 7788',
        clientEmail: 'dibu@gmail.com',
        date: todayStr,
        startTime: makeDate('11:00'),
        endTime: makeDate('11:20'),
        status: 'WAITING',
        queueTicket: 'T-003',
        checkInTime: makeDate('10:45')
      },
      {
        businessId: barberia.id,
        serviceId: corte.id,
        clientName: 'Julián Álvarez',
        clientPhone: '+54 11 6677 8899',
        clientEmail: 'julian@gmail.com',
        date: todayStr,
        startTime: makeDate('11:30'),
        endTime: makeDate('12:00'),
        status: 'WAITING',
        queueTicket: 'T-004',
        checkInTime: makeDate('10:50')
      },
      {
        businessId: barberia.id,
        serviceId: corte.id,
        clientName: 'Enzo Fernández',
        clientPhone: '+54 11 7788 9900',
        clientEmail: 'enzo@gmail.com',
        date: todayStr,
        startTime: makeDate('14:00'),
        endTime: makeDate('14:30'),
        status: 'RESERVED',
        queueTicket: 'T-005'
      },
      {
        businessId: barberia.id,
        serviceId: premium.id,
        clientName: 'Alexis Mac Allister',
        clientPhone: '+54 11 8899 0011',
        clientEmail: 'alexis@gmail.com',
        date: todayStr,
        startTime: makeDate('15:00'),
        endTime: makeDate('15:50'),
        status: 'RESERVED',
        queueTicket: 'T-006'
      },
      {
        businessId: barberia.id,
        serviceId: barba.id,
        clientName: 'Lautaro Martínez',
        clientPhone: '+54 11 9900 1122',
        clientEmail: 'lautaro@gmail.com',
        date: todayStr,
        startTime: makeDate('16:00'),
        endTime: makeDate('16:20'),
        status: 'RESERVED',
        queueTicket: 'T-007'
      }
    ]
  });

  // ==========================================
  // COMERCIO 2: Barbería El Bigote - Palermo (Mismo grupo / sucursal)
  // ==========================================
  const barberiaPalermo = await prisma.business.create({
    data: {
      name: 'Barbería El Bigote - Palermo',
      slug: 'barberia-palermo',
      email: 'palermo@barberiaelbigote.com',
      phone: '+54 11 4455-8899',
      address: 'Honduras 4850, Palermo Soho, CABA',
      groupKey: 'barberia-el-bigote',
      timezone,
      adminPin: hashedDefaultPin,
      slotIntervalMinutes: 15,
      operatingHours: {
        create: [
          { dayOfWeek: 0, openTime: '10:00', closeTime: '19:00', isClosed: true },
          { dayOfWeek: 1, openTime: '10:00', closeTime: '19:00', isClosed: false },
          { dayOfWeek: 2, openTime: '10:00', closeTime: '19:00', isClosed: false },
          { dayOfWeek: 3, openTime: '10:00', closeTime: '19:00', isClosed: false },
          { dayOfWeek: 4, openTime: '10:00', closeTime: '19:00', isClosed: false },
          { dayOfWeek: 5, openTime: '10:00', closeTime: '19:00', isClosed: false },
          { dayOfWeek: 6, openTime: '10:00', closeTime: '19:00', isClosed: false },
        ]
      },
      services: {
        create: [
          {
            name: 'Corte Tradicional',
            description: 'Lavado, corte a tijera o máquina y peinado con cera mate.',
            durationMinutes: 30,
            price: 6500.0,
            isActive: true
          },
          {
            name: 'Perfilado y Cuidado de Barba',
            description: 'Recorte, toalla caliente y navaja tradicional.',
            durationMinutes: 20,
            price: 4500.0,
            isActive: true
          }
        ]
      }
    }
  });

  // ==========================================
  // COMERCIO 3: Kinesiología & Bienestar
  // ==========================================
  const kinesio = await prisma.business.create({
    data: {
      name: 'Kinesiología & Bienestar',
      slug: 'kinesio-bienestar',
      email: 'turnos@kinesiobienestar.com',
      phone: '+54 11 5566-7788',
      address: 'Av. Santa Fe 2500, Barrio Norte, CABA',
      groupKey: null,
      timezone,
      adminPin: hashedDefaultPin,
      slotIntervalMinutes: 30,
      // Horarios: Lunes a Viernes de 08:00 a 18:00
      operatingHours: {
        create: [
          { dayOfWeek: 0, openTime: '08:00', closeTime: '18:00', isClosed: true }, // Domingo
          { dayOfWeek: 1, openTime: '08:00', closeTime: '18:00', isClosed: false }, // Lunes
          { dayOfWeek: 2, openTime: '08:00', closeTime: '18:00', isClosed: false }, // Martes
          { dayOfWeek: 3, openTime: '08:00', closeTime: '18:00', isClosed: false }, // Miércoles
          { dayOfWeek: 4, openTime: '08:00', closeTime: '18:00', isClosed: false }, // Jueves
          { dayOfWeek: 5, openTime: '08:00', closeTime: '18:00', isClosed: false }, // Viernes
          { dayOfWeek: 6, openTime: '08:00', closeTime: '18:00', isClosed: true }, // Sábado
        ]
      },
      services: {
        create: [
          {
            name: 'Sesión Fisioterapia y Rehabilitación',
            description: 'Magnetoterapia, ultrasonido, ejercicios propioceptivos y kinesiología motora.',
            durationMinutes: 45,
            price: 12000.0,
            isActive: true
          },
          {
            name: 'Evaluación Postural Integral',
            description: 'Diagnóstico biomecánico, estudio de pisada y plan de ejercicios RPG.',
            durationMinutes: 60,
            price: 15000.0,
            isActive: true
          }
        ]
      }
    },
    include: {
      services: true
    }
  });

  const [fisio, postural] = kinesio.services;

  await prisma.appointment.createMany({
    data: [
      {
        businessId: kinesio.id,
        serviceId: fisio.id,
        clientName: 'Carla Vizzotti',
        clientPhone: '+54 11 1122 3344',
        clientEmail: 'carla@gmail.com',
        date: todayStr,
        startTime: makeDate('09:00'),
        endTime: makeDate('09:45'),
        status: 'WAITING',
        queueTicket: 'K-001',
        checkInTime: makeDate('08:50')
      },
      {
        businessId: kinesio.id,
        serviceId: postural.id,
        clientName: 'Martina Stoessel',
        clientPhone: '+54 11 2233 5566',
        clientEmail: 'tini@gmail.com',
        date: todayStr,
        startTime: makeDate('14:00'),
        endTime: makeDate('15:00'),
        status: 'RESERVED',
        queueTicket: 'K-002'
      },
      {
        businessId: kinesio.id,
        serviceId: fisio.id,
        clientName: 'Manuel Belgrano',
        clientPhone: '+54 11 3344 6677',
        clientEmail: 'manuel@gmail.com',
        date: todayStr,
        startTime: makeDate('15:30'),
        endTime: makeDate('16:15'),
        status: 'RESERVED',
        queueTicket: 'K-003'
      }
    ]
  });

  console.log('✅ Seed completado con éxito:');
  console.log(`   - Comercio 1: ${barberia.name} (Slug: /b/${barberia.slug}, PIN: ${defaultPin})`);
  console.log(`   - Comercio 2: ${kinesio.name} (Slug: /b/${kinesio.slug}, PIN: ${defaultPin})`);
  console.log(`   - Turnos creados para la fecha: ${todayStr}`);
}

main()
  .catch((e) => {
    console.error('❌ Error ejecutando seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
