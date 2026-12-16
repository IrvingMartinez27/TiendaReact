// Verificación de la entrega (T7-1 / T7-2).
// Uso:  node Docs/qa/verificar-pruebas.mjs [carpeta_extra_para_copiar_el_reporte]
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const backend = join(root, 'backend');
const frontend = join(root, 'frontend');
const reportPath = join(root, 'Docs', 'qa', 'REPORTE_PRUEBAS.md');

const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

console.log('1/3 Ejecutando pruebas del backend...');
const testFiles = readdirSync(join(backend, 'tests'))
  .filter((file) => file.endsWith('.test.js'))
  .map((file) => `tests/${file}`);

const tests = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...testFiles], {
  cwd: backend,
  encoding: 'utf8',
  maxBuffer: 20 * 1024 * 1024,
  // Sin clave: las pruebas nunca deben consumir saldo de la API de IA.
  env: { ...process.env, ANTHROPIC_API_KEY: '' },
});

const results = [...tests.stdout.matchAll(/^(not ok|ok) \d+ - (.+)$/gm)].map((match) => ({
  passed: match[1] === 'ok',
  name: match[2].replaceAll('\\#', '#'),
}));
const failed = results.filter((result) => !result.passed);
const testsOk = tests.status === 0 && results.length > 0 && failed.length === 0;

// "RF-3, RF-5" o "RF-1 (" -> requisitos que cubre cada prueba
const coverage = Array.from({ length: 12 }, (_, index) => {
  const id = `RF-${index + 1}`;
  const matching = results.filter((result) => new RegExp(`${id}(?!\\d)`).test(result.name));
  return {
    id,
    total: matching.length,
    ok: matching.length > 0 && matching.every((result) => result.passed),
  };
});

console.log('2/3 Compilando el frontend para producción...');
const build = spawnSync('npm run build', { cwd: frontend, encoding: 'utf8', shell: true });
const buildOk = build.status === 0;

console.log('3/3 Revisando que no haya secretos en el repositorio...');
const tracked = git('ls-files').split('\n');
const trackedEnv = tracked.filter((file) => /(^|\/)\.env$/.test(file));
const leaked = spawnSync('git', ['grep', '-lE', 'sk-ant-[A-Za-z0-9_-]{20,}|mongodb\\+srv://[^<:]+:[^<@]+@'], {
  cwd: root,
  encoding: 'utf8',
}).stdout.trim();
const secretsOk = trackedEnv.length === 0 && leaked === '';

const allOk = testsOk && buildOk && secretsOk && coverage.every((item) => item.ok);
const mark = (ok) => (ok ? '✅' : '❌');

const report = `# Reporte de verificación — Tienda (POS)

- **Fecha:** ${new Date().toLocaleString('es-MX')}
- **Rama / commit:** ${git('branch', '--show-current')} @ ${git('rev-parse', '--short', 'HEAD')}
- **Resultado general:** ${mark(allOk)} ${allOk ? 'Todo en orden' : 'Hay puntos por corregir'}

## Verificaciones automáticas

| Verificación | Resultado |
| :--- | :--- |
| Pruebas del backend (\`node --test\`) | ${mark(testsOk)} ${results.length - failed.length} de ${results.length} aprobadas |
| Build de producción (\`npm run build\`) | ${mark(buildOk)} ${buildOk ? 'sin errores' : 'falló'} |
| Sin \`.env\` ni claves en el repositorio | ${mark(secretsOk)} ${secretsOk ? 'sin hallazgos' : [...trackedEnv, leaked].filter(Boolean).join(', ')} |

## Cobertura por requisito

| Requisito | Pruebas que lo mencionan | Resultado |
| :--- | :--- | :--- |
${coverage.map((item) => `| ${item.id} | ${item.total} | ${mark(item.ok)} |`).join('\n')}

## Detalle de pruebas

${results.map((result) => `- ${mark(result.passed)} ${result.name}`).join('\n')}

## Alcance de estas pruebas

Las pruebas usan repositorios en memoria y respuestas de IA simuladas: comprueban reglas de
negocio, códigos HTTP y permisos, pero **no** las consultas reales contra MongoDB.

## Demo manual (ST7-2-1) — marcar con una base de datos real

Preparación: \`MONGO_URI\` en \`backend/.env\`, \`npm --prefix backend run seed:users\`,
\`npm --prefix backend run dev\` y \`npm --prefix frontend run dev\`. Abrir http://localhost:5173.

- [ ] Login de administrador y de cajero (el cajero no ve Inventario, Corte ni Usuarios)
- [ ] Alta de categoría, proveedor y producto (precio de venta calculado)
- [ ] Cobro en POS: efectivo, tarjeta y mixto; el stock baja
- [ ] La venta aparece en Historial
- [ ] Alta y liquidación de un deudor
- [ ] Corte de turno en dos pasos con predicción de IA
- [ ] Dashboard con cifras reales y botón Analizar (requiere ventas de 2 días distintos)
`;

writeFileSync(reportPath, report, 'utf8');

const copyTo = process.argv[2];
if (copyTo) {
  mkdirSync(copyTo, { recursive: true });
  copyFileSync(reportPath, join(copyTo, 'REPORTE_PRUEBAS.md'));
}

console.log(
  `\nPruebas: ${results.length - failed.length}/${results.length} | Build: ${buildOk ? 'OK' : 'ERROR'} | Secretos: ${secretsOk ? 'OK' : 'REVISAR'}`
);
for (const item of coverage.filter((entry) => !entry.ok)) console.log(`Sin cobertura aprobada: ${item.id}`);
for (const result of failed) console.log(`Falló: ${result.name}`);
console.log(`Reporte: ${reportPath}`);
process.exit(allOk ? 0 : 1);
