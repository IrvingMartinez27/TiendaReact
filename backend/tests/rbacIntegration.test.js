import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { createLoginRateLimiter } from '../src/middlewares/loginRateLimiter.js';

const TEST_JWT_SECRET = 'secreto_verificacion_dia4_rbac_tienda_2026_seguro';
const ADMIN_ID = '507f1f77bcf86cd799439021';
const CAJERO_ID = '507f1f77bcf86cd799439022';

const createSharedRepo = async () => {
  const [adminHash, cajeroHash] = await Promise.all([
    bcrypt.hash('Admin123!', 4),
    bcrypt.hash('Cajero123!', 4),
  ]);

  const users = [
    {
      _id: ADMIN_ID,
      name: 'Admin Verificacion',
      email: 'admin@tienda.mx',
      password: adminHash,
      role: 'admin',
      active: true,
    },
    {
      _id: CAJERO_ID,
      name: 'Cajero Verificacion',
      email: 'cajero@tienda.mx',
      password: cajeroHash,
      role: 'cajero',
      active: true,
    },
  ];

  return {
    users,
    isValidId: (id) => mongoose.Types.ObjectId.isValid(id),
    findPaginated: async () => users,
    count: async () => users.length,
    findById: async (id) => users.find((u) => u._id === id) || null,
    findByEmail: async (email) => users.find((u) => u.email === email) || null,
    findByEmailWithPassword: async (email) => users.find((u) => u.email === email) || null,
    create: async (payload) => ({ _id: new mongoose.Types.ObjectId().toString(), ...payload }),
    updateById: async (id, updates) => {
      const target = users.find((u) => u._id === id);
      if (!target) return null;
      Object.assign(target, updates);
      return target;
    },
  };
};

const startVerificationServer = async () => {
  const userRepository = await createSharedRepo();
  const rateLimiter = createLoginRateLimiter({ maxAttempts: 5, blockDurationMs: 60_000 });

  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    authOptions: {
      userRepository,
      rateLimiter,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
    },
    usersOptions: {
      userRepository,
      jwtSecret: TEST_JWT_SECRET,
    },
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}`, userRepository });
    });
  });
};

test('Expiracion y manipulacion de JWT devuelve HTTP 401 en todas las rutas privadas de /api/auth y /api/users', async () => {
  const { server, baseUrl } = await startVerificationServer();

  try {
    const expiredAdminToken = jwt.sign(
      { sub: ADMIN_ID, email: 'admin@tienda.mx', role: 'admin', name: 'Admin' },
      TEST_JWT_SECRET,
      { expiresIn: -5 }
    );
    const tamperedToken = `${expiredAdminToken}manipulado`;

    const protectedEndpoints = [
      { method: 'GET', path: '/api/auth/me' },
      { method: 'GET', path: '/api/auth/admin-check' },
      { method: 'GET', path: '/api/users' },
      { method: 'GET', path: `/api/users/${CAJERO_ID}` },
      { method: 'POST', path: '/api/users', body: { name: 'X', email: 'x@tienda.mx', password: 'Password1!', role: 'cajero' } },
      { method: 'PUT', path: `/api/users/${CAJERO_ID}`, body: { name: 'Editado' } },
      { method: 'PATCH', path: `/api/users/${CAJERO_ID}/status`, body: { active: false } },
      { method: 'DELETE', path: `/api/users/${CAJERO_ID}` },
    ];

    for (const endpoint of protectedEndpoints) {
      const expiredRes = await fetch(`${baseUrl}${endpoint.path}`, {
        method: endpoint.method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${expiredAdminToken}`,
        },
        body: endpoint.body ? JSON.stringify(endpoint.body) : undefined,
      });
      const expiredBody = await expiredRes.json();
      assert.equal(expiredRes.status, 401, `${endpoint.method} ${endpoint.path} debe responder 401 ante JWT expirado`);
      assert.equal(expiredBody.error.code, 'TOKEN_EXPIRED');

      const tamperedRes = await fetch(`${baseUrl}${endpoint.path}`, {
        method: endpoint.method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tamperedToken}`,
        },
        body: endpoint.body ? JSON.stringify(endpoint.body) : undefined,
      });
      const tamperedBody = await tamperedRes.json();
      assert.equal(tamperedRes.status, 401, `${endpoint.method} ${endpoint.path} debe responder 401 ante JWT alterado`);
      assert.equal(tamperedBody.error.code, 'INVALID_TOKEN');
    }
  } finally {
    server.close();
  }
});

test('Rol cajero recibe HTTP 403 FORBIDDEN en todos los metodos de /api/users y en /api/auth/admin-check (RF-12)', async () => {
  const { server, baseUrl } = await startVerificationServer();

  try {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'cajero@tienda.mx', password: 'Cajero123!' }),
    });
    const { token: cajeroToken } = await loginRes.json();

    const adminOnlyEndpoints = [
      { method: 'GET', path: '/api/auth/admin-check' },
      { method: 'GET', path: '/api/users' },
      { method: 'GET', path: `/api/users/${ADMIN_ID}` },
      { method: 'POST', path: '/api/users', body: { name: 'Nuevo', email: 'nuevo@tienda.mx', password: 'Password1!', role: 'cajero' } },
      { method: 'PUT', path: `/api/users/${ADMIN_ID}`, body: { name: 'Hack' } },
      { method: 'PATCH', path: `/api/users/${ADMIN_ID}`, body: { role: 'cajero' } },
      { method: 'PATCH', path: `/api/users/${ADMIN_ID}/status`, body: { active: false } },
      { method: 'DELETE', path: `/api/users/${ADMIN_ID}` },
    ];

    for (const endpoint of adminOnlyEndpoints) {
      const res = await fetch(`${baseUrl}${endpoint.path}`, {
        method: endpoint.method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cajeroToken}`,
        },
        body: endpoint.body ? JSON.stringify(endpoint.body) : undefined,
      });
      const body = await res.json();

      assert.equal(res.status, 403, `${endpoint.method} ${endpoint.path} debe bloquear al cajero con HTTP 403`);
      assert.equal(body.ok, false);
      assert.equal(body.error.code, 'FORBIDDEN');
    }
  } finally {
    server.close();
  }
});

test('Usuario desactivado con token previo recibe HTTP 403 ACCOUNT_INACTIVE en /api/auth/me', async () => {
  const { server, baseUrl, userRepository } = await startVerificationServer();

  try {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'cajero@tienda.mx', password: 'Cajero123!' }),
    });
    const { token } = await loginRes.json();

    // Admin desactiva cuenta del cajero mientras tiene sesión previa
    userRepository.users.find((u) => u._id === CAJERO_ID).active = false;

    const meRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const meBody = await meRes.json();

    assert.equal(meRes.status, 403);
    assert.equal(meBody.error.code, 'ACCOUNT_INACTIVE');
  } finally {
    server.close();
  }
});
