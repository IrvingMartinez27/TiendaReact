import assert from 'node:assert/strict';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { createLoginRateLimiter } from '../src/middlewares/loginRateLimiter.js';

const TEST_JWT_SECRET = 'secreto_de_pruebas_users_tienda_2026_super_seguro';
const ADMIN_ID = '507f1f77bcf86cd799439011';
const CAJERO_ID = '507f1f77bcf86cd799439012';

const createInMemoryUsersRepository = async () => {
  const [adminHash, cajeroHash] = await Promise.all([
    bcrypt.hash('Admin123!', 4),
    bcrypt.hash('Cajero123!', 4),
  ]);

  const records = [
    {
      _id: ADMIN_ID,
      name: 'Administrador Principal',
      email: 'admin@tienda.mx',
      password: adminHash,
      role: 'admin',
      active: true,
      createdAt: new Date('2026-12-06T10:00:00Z'),
      updatedAt: new Date('2026-12-06T10:00:00Z'),
    },
    {
      _id: CAJERO_ID,
      name: 'Cajero Mostrador',
      email: 'cajero@tienda.mx',
      password: cajeroHash,
      role: 'cajero',
      active: true,
      createdAt: new Date('2026-12-06T11:00:00Z'),
      updatedAt: new Date('2026-12-06T11:00:00Z'),
    },
  ];

  const matchesFilter = (user, filter = {}) => {
    if (filter.role && user.role !== filter.role) return false;
    if (typeof filter.active === 'boolean' && user.active !== filter.active) return false;
    if (Array.isArray(filter.$or)) {
      const anyMatch = filter.$or.some((clause) => {
        if (clause.name instanceof RegExp) return clause.name.test(user.name);
        if (clause.email instanceof RegExp) return clause.email.test(user.email);
        return false;
      });
      if (!anyMatch) return false;
    }
    return true;
  };

  return {
    records,
    isValidId: (id) => mongoose.Types.ObjectId.isValid(id),
    findPaginated: async ({ filter, skip, limit }) =>
      records
        .filter((u) => matchesFilter(u, filter))
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(skip, skip + limit),
    count: async (filter) => records.filter((u) => matchesFilter(u, filter)).length,
    findById: async (id) => records.find((u) => u._id === id) || null,
    findByEmail: async (email) => records.find((u) => u.email === email) || null,
    findByEmailWithPassword: async (email) => records.find((u) => u.email === email) || null,
    create: async (payload) => {
      const hashedPassword = await bcrypt.hash(payload.password, 4);
      const created = {
        _id: new mongoose.Types.ObjectId().toString(),
        name: payload.name,
        email: payload.email,
        password: hashedPassword,
        role: payload.role,
        active: payload.active ?? true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      records.push(created);
      return created;
    },
    updateById: async (id, updates) => {
      const target = records.find((u) => u._id === id);
      if (!target) return null;

      if (updates.name !== undefined) target.name = updates.name;
      if (updates.email !== undefined) target.email = updates.email;
      if (updates.role !== undefined) target.role = updates.role;
      if (updates.active !== undefined) target.active = updates.active;
      if (updates.password !== undefined) {
        target.password = await bcrypt.hash(updates.password, 4);
      }
      target.updatedAt = new Date();
      return target;
    },
  };
};

const startUsersTestServer = async () => {
  const userRepository = await createInMemoryUsersRepository();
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

  const serverInfo = await new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });

  const loginAs = async (email, password) => {
    const res = await fetch(`${serverInfo.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const body = await res.json();
    return body.token;
  };

  return { ...serverInfo, userRepository, loginAs };
};

test('GET /api/users rechaza peticiones sin token con HTTP 401 y de cajero con HTTP 403 (RF-12)', async () => {
  const { server, baseUrl, loginAs } = await startUsersTestServer();

  try {
    const noAuthRes = await fetch(`${baseUrl}/api/users`);
    assert.equal(noAuthRes.status, 401);

    const cajeroToken = await loginAs('cajero@tienda.mx', 'Cajero123!');

    const listRes = await fetch(`${baseUrl}/api/users`, {
      headers: { Authorization: `Bearer ${cajeroToken}` },
    });
    assert.equal(listRes.status, 403);

    const createRes = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cajeroToken}`,
      },
      body: JSON.stringify({
        name: 'Intento Cajero',
        email: 'otro@tienda.mx',
        password: 'Password123!',
        role: 'cajero',
      }),
    });
    assert.equal(createRes.status, 403);
  } finally {
    server.close();
  }
});

test('CRUD completo de /api/users para administrador: listar, crear con bcrypt, editar y desactivar logicamente (RF-12)', async () => {
  const { server, baseUrl, userRepository, loginAs } = await startUsersTestServer();

  try {
    const adminToken = await loginAs('admin@tienda.mx', 'Admin123!');
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    // 1. Listar paginado sin exponer password
    const listRes = await fetch(`${baseUrl}/api/users?page=1&limit=10`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.ok, true);
    assert.equal(listBody.pagination.total, 2);
    assert.equal(listBody.users[0].password, undefined);

    // 2. Crear nuevo usuario con hash bcrypt
    const createRes = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Laura Ventas',
        email: 'LAURA@TIENDA.MX',
        password: 'PasswordInicial1!',
        role: 'cajero',
      }),
    });
    const createBody = await createRes.json();
    assert.equal(createRes.status, 201);
    assert.equal(createBody.user.email, 'laura@tienda.mx');
    assert.equal(createBody.user.role, 'cajero');
    assert.equal(createBody.user.active, true);
    assert.equal(createBody.user.password, undefined);

    const storedRecord = userRepository.records.find((u) => u.email === 'laura@tienda.mx');
    assert.ok(storedRecord.password.startsWith('$2'));
    assert.notEqual(storedRecord.password, 'PasswordInicial1!');

    // 3. Correo duplicado responde HTTP 409
    const dupRes = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Laura Duplicada',
        email: 'laura@tienda.mx',
        password: 'PasswordInicial1!',
        role: 'cajero',
      }),
    });
    const dupBody = await dupRes.json();
    assert.equal(dupRes.status, 409);
    assert.equal(dupBody.error.code, 'DUPLICATE_KEY');

    // 4. Editar nombre, rol y contraseña
    const updateRes = await fetch(`${baseUrl}/api/users/${createBody.user.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Laura Supervisora',
        role: 'admin',
        password: 'NuevaPassword2!',
      }),
    });
    const updateBody = await updateRes.json();
    assert.equal(updateRes.status, 200);
    assert.equal(updateBody.user.name, 'Laura Supervisora');
    assert.equal(updateBody.user.role, 'admin');

    // Confirmar login con la nueva contraseña
    const lauraLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'laura@tienda.mx', password: 'NuevaPassword2!' }),
    });
    assert.equal(lauraLoginRes.status, 200);

    // 5. Desactivación lógica (DELETE /api/users/:id) bloquea futuros logins con 403
    const deactivateRes = await fetch(`${baseUrl}/api/users/${createBody.user.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const deactivateBody = await deactivateRes.json();
    assert.equal(deactivateRes.status, 200);
    assert.equal(deactivateBody.user.active, false);

    const blockedLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'laura@tienda.mx', password: 'NuevaPassword2!' }),
    });
    const blockedLoginBody = await blockedLoginRes.json();
    assert.equal(blockedLoginRes.status, 403);
    assert.equal(blockedLoginBody.error.code, 'ACCOUNT_INACTIVE');
  } finally {
    server.close();
  }
});

test('Validaciones de /api/users: ID malformado (400), datos invalidos (422) y bloqueo de autodesactivacion (422)', async () => {
  const { server, baseUrl, loginAs } = await startUsersTestServer();

  try {
    const adminToken = await loginAs('admin@tienda.mx', 'Admin123!');
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    // ID malformado -> 400
    const badIdRes = await fetch(`${baseUrl}/api/users/id-no-valido`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const badIdBody = await badIdRes.json();
    assert.equal(badIdRes.status, 400);
    assert.equal(badIdBody.error.code, 'INVALID_IDENTIFIER');

    // Payload inválido -> 422
    const invalidRes = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ name: 'A', email: 'correo-invalido', password: '123', role: 'jefe' }),
    });
    const invalidBody = await invalidRes.json();
    assert.equal(invalidRes.status, 422);
    assert.equal(invalidBody.error.code, 'VALIDATION_ERROR');

    // Autodesactivación bloqueada -> 422
    const selfDeactivateRes = await fetch(`${baseUrl}/api/users/${ADMIN_ID}/status`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ active: false }),
    });
    const selfDeactivateBody = await selfDeactivateRes.json();
    assert.equal(selfDeactivateRes.status, 422);
    assert.equal(selfDeactivateBody.error.code, 'SELF_MODIFICATION_NOT_ALLOWED');
  } finally {
    server.close();
  }
});
