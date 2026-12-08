import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { createLoginRateLimiter } from '../src/middlewares/loginRateLimiter.js';

const TEST_JWT_SECRET = 'secreto_de_pruebas_jwt_tienda_2026_super_seguro';

const createInMemoryUserRepository = async () => {
  const [adminPasswordHash, cajeroPasswordHash, inactivePasswordHash] = await Promise.all([
    bcrypt.hash('Admin123!', 4),
    bcrypt.hash('Cajero123!', 4),
    bcrypt.hash('Inactivo123!', 4),
  ]);

  const users = [
    {
      _id: '507f1f77bcf86cd799439011',
      name: 'Administrador Prueba',
      email: 'admin@tienda.mx',
      password: adminPasswordHash,
      role: 'admin',
      active: true,
    },
    {
      _id: '507f1f77bcf86cd799439012',
      name: 'Cajero Prueba',
      email: 'cajero@tienda.mx',
      password: cajeroPasswordHash,
      role: 'cajero',
      active: true,
    },
    {
      _id: '507f1f77bcf86cd799439013',
      name: 'Usuario Inactivo',
      email: 'inactivo@tienda.mx',
      password: inactivePasswordHash,
      role: 'cajero',
      active: false,
    },
  ];

  return {
    findByEmailWithPassword: async (email) => users.find((u) => u.email === email) || null,
    findById: async (id) => users.find((u) => u._id === id) || null,
  };
};

const startAuthTestServer = async ({ maxAttempts = 5, blockDurationMs = 60_000 } = {}) => {
  const userRepository = await createInMemoryUserRepository();
  const rateLimiter = createLoginRateLimiter({ maxAttempts, blockDurationMs });

  const app = createApp({
    corsOrigins: ['http://localhost:5173'],
    authOptions: {
      userRepository,
      rateLimiter,
      jwtSecret: TEST_JWT_SECRET,
      jwtExpiresIn: '1h',
    },
  });

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}`, rateLimiter });
    });
  });
};

test('POST /api/auth/login valida bcrypt, cuenta activa y emite JWT firmado sin exponer password (RF-1)', async () => {
  const { server, baseUrl } = await startAuthTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ADMIN@TIENDA.MX', password: 'Admin123!' }),
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.ok, true);
    assert.equal(typeof body.token, 'string');
    assert.equal(body.user.email, 'admin@tienda.mx');
    assert.equal(body.user.role, 'admin');
    assert.equal(body.user.password, undefined);

    const decoded = jwt.verify(body.token, TEST_JWT_SECRET);
    assert.equal(decoded.role, 'admin');
    assert.equal(decoded.email, 'admin@tienda.mx');
  } finally {
    server.close();
  }
});

test('POST /api/auth/login rechaza campos vacios con HTTP 422', async () => {
  const { server, baseUrl } = await startAuthTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '', password: '' }),
    });
    const body = await res.json();

    assert.equal(res.status, 422);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
  } finally {
    server.close();
  }
});

test('POST /api/auth/login rechaza cuenta inactiva con HTTP 403 sin emitir token (RF-1)', async () => {
  const { server, baseUrl } = await startAuthTestServer();

  try {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'inactivo@tienda.mx', password: 'Inactivo123!' }),
    });
    const body = await res.json();

    assert.equal(res.status, 403);
    assert.equal(body.ok, false);
    assert.equal(body.error.code, 'ACCOUNT_INACTIVE');
    assert.equal(body.token, undefined);
  } finally {
    server.close();
  }
});

test('POST /api/auth/login aplica bloqueo temporal HTTP 429 tras 5 intentos fallidos (ST2-1-2)', async () => {
  const { server, baseUrl } = await startAuthTestServer({
    maxAttempts: 5,
    blockDurationMs: 60_000,
  });

  try {
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@tienda.mx', password: 'PasswordIncorrecta' }),
      });
      const body = await res.json();

      assert.equal(res.status, 401);
      assert.equal(body.error.code, 'INVALID_CREDENTIALS');
    }

    const fifthRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@tienda.mx', password: 'PasswordIncorrecta' }),
    });
    const fifthBody = await fifthRes.json();

    assert.equal(fifthRes.status, 429);
    assert.equal(fifthBody.error.code, 'LOGIN_RATE_LIMITED');
    assert.ok(Number(fifthRes.headers.get('retry-after')) > 0);

    // Incluso con credenciales válidas, el bloqueo temporal sigue activo
    const blockedRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@tienda.mx', password: 'Admin123!' }),
    });
    const blockedBody = await blockedRes.json();

    assert.equal(blockedRes.status, 429);
    assert.equal(blockedBody.error.code, 'LOGIN_RATE_LIMITED');
  } finally {
    server.close();
  }
});

test('Middleware authenticate responde HTTP 401 ante token ausente, manipulado o expirado (ST2-2-1)', async () => {
  const { server, baseUrl } = await startAuthTestServer();

  try {
    // 1. Token ausente
    const missingRes = await fetch(`${baseUrl}/api/auth/me`);
    const missingBody = await missingRes.json();
    assert.equal(missingRes.status, 401);
    assert.equal(missingBody.error.code, 'TOKEN_MISSING');

    // 2. Token alterado / firma inválida
    const badRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: 'Bearer token.alterado.invalido' },
    });
    const badBody = await badRes.json();
    assert.equal(badRes.status, 401);
    assert.equal(badBody.error.code, 'INVALID_TOKEN');

    // 3. Token expirado
    const expiredToken = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', email: 'admin@tienda.mx', role: 'admin', name: 'Admin' },
      TEST_JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    const expiredBody = await expiredRes.json();
    assert.equal(expiredRes.status, 401);
    assert.equal(expiredBody.error.code, 'TOKEN_EXPIRED');
  } finally {
    server.close();
  }
});

test('Middleware requireRole bloquea cajero con HTTP 403 y permite admin con HTTP 200 (ST2-2-2)', async () => {
  const { server, baseUrl } = await startAuthTestServer();

  try {
    // Login cajero
    const cajeroLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'cajero@tienda.mx', password: 'Cajero123!' }),
    });
    const { token: cajeroToken } = await cajeroLogin.json();

    // Cajero puede ver /api/auth/me
    const cajeroMeRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${cajeroToken}` },
    });
    assert.equal(cajeroMeRes.status, 200);

    // Cajero bloqueado con 403 en ruta administrativa
    const cajeroAdminRes = await fetch(`${baseUrl}/api/auth/admin-check`, {
      headers: { Authorization: `Bearer ${cajeroToken}` },
    });
    const cajeroAdminBody = await cajeroAdminRes.json();
    assert.equal(cajeroAdminRes.status, 403);
    assert.equal(cajeroAdminBody.error.code, 'FORBIDDEN');

    // Login admin
    const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@tienda.mx', password: 'Admin123!' }),
    });
    const { token: adminToken } = await adminLogin.json();

    // Admin permitido con 200
    const adminCheckRes = await fetch(`${baseUrl}/api/auth/admin-check`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const adminCheckBody = await adminCheckRes.json();
    assert.equal(adminCheckRes.status, 200);
    assert.equal(adminCheckBody.ok, true);
  } finally {
    server.close();
  }
});
