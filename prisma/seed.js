const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const db = new PrismaClient();

async function main() {
  const adminEmail = "admin@roysc.local";
  const exists = await db.user.findUnique({ where: { email: adminEmail } });
  if (!exists) {
    await db.user.create({
      data: {
        name: "Administrador",
        email: adminEmail,
        passwordHash: await bcrypt.hash("Roysc2026!", 10),
        role: "ADMIN",
        active: true,
      },
    });
  }

  const count = await db.trip.count();
  if (count > 0) return;

  await db.trip.create({
    data: {
      date: new Date("2026-11-28T12:00:00Z"),
      buyer: "Primo",
      title: "Compra Mercadería Lima - Centro",
      destination: "Lima",
      amountGiven: 1500,
      source: "EXTERNO",
      returnedAmount: 75,
      returnedMethod: "EFECTIVO",
      notes: "Viaje de reposición de stock",
      receipts: {
        create: [
          {
            date: new Date("2026-11-28T14:30:00Z"),
            receiptNumber: "B001-00452",
            supplier: "Importadora Dragón S.A.C.",
            amount: 820,
            source: "EXTERNO",
            photoStatus: "NONE",
            notes: "Accesorios y cocina",
          },
          {
            date: new Date("2026-11-28T16:15:00Z"),
            receiptNumber: "B002-01891",
            supplier: "Comercial Mesa Redonda",
            amount: 465,
            source: "EXTERNO",
            photoStatus: "NONE",
            notes: "Artículos navideños",
          },
        ],
      },
      expenses: {
        create: [
          { date: new Date("2026-11-28T09:00:00Z"), category: "Pasajes", amount: 55, notes: "Ida y vuelta" },
          { date: new Date("2026-11-28T13:30:00Z"), category: "Comida", amount: 25, notes: "Almuerzo" },
          { date: new Date("2026-11-28T17:30:00Z"), category: "Flete / Carga", amount: 40, notes: "Estiba y movilidad" },
        ],
      },
    },
  });

  await db.trip.create({
    data: {
      date: new Date("2026-12-01T10:00:00Z"),
      buyer: "Kai",
      title: "Reposición Local - Mayorista",
      destination: "Local",
      amountGiven: 420,
      source: "CAJA",
      returnedAmount: 0,
      returnedMethod: "NINGUNO",
      notes: "Pagado directo de caja",
      receipts: {
        create: [
          {
            date: new Date("2026-12-01T11:00:00Z"),
            receiptNumber: "F001-00912",
            supplier: "Distribuidora Central",
            amount: 405,
            source: "CAJA",
            photoStatus: "NONE",
            notes: "Limpieza y hogar",
          },
        ],
      },
      expenses: {
        create: [
          { date: new Date("2026-12-01T11:30:00Z"), category: "Movilidad", amount: 15, notes: "Taxi carga" },
        ],
      },
    },
  });
}

main()
  .then(() => console.log("Seed OK"))
  .finally(() => db.$disconnect());
