import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';

const DEFAULT_USERS = [
  {
    name: 'Administrador Tienda',
    email: process.env.SEED_ADMIN_EMAIL || 'admin@tienda.mx',
    password: process.env.SEED_ADMIN_PASSWORD || 'Admin123!',
    role: 'admin',
    active: true,
  },
  {
    name: 'Cajero Turno',
    email: process.env.SEED_CAJERO_EMAIL || 'cajero@tienda.mx',
    password: process.env.SEED_CAJERO_PASSWORD || 'Cajero123!',
    role: 'cajero',
    active: true,
  },
];

const seedUsers = async () => {
  await connectDB();

  try {
    const results = await Promise.all(
      DEFAULT_USERS.map(async (userData) => {
        const existing = await User.findOne({ email: userData.email });
        if (existing) {
          return { email: userData.email, role: existing.role, status: 'ya existía' };
        }

        const created = await User.create(userData);
        return { email: created.email, role: created.role, status: 'creado' };
      })
    );

    results.forEach((item) => {
      console.log(`[SEED] Usuario ${item.email} (${item.role}): ${item.status}`);
    });
  } finally {
    await disconnectDB();
  }
};

seedUsers().catch((error) => {
  console.error(`[SEED] Error al sembrar usuarios: ${error.message}`);
  process.exit(1);
});
