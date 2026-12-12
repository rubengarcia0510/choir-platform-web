import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = fileURLToPath(new URL('../src/app/', import.meta.url));

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    return entry.isDirectory()
      ? sourceFiles(path)
      : path.endsWith('.ts') ? [path] : [];
  });
}

function source(path) {
  return readFileSync(join(appRoot, path), 'utf8');
}

function requireCondition(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const coreAuthPaths = [
  join(appRoot, 'auth', 'domain'),
  join(appRoot, 'auth', 'application')
];

for (const directory of coreAuthPaths) {
  for (const path of sourceFiles(directory)) {
    const content = readFileSync(path, 'utf8');
    requireCondition(
      !/@angular\/common\/http|\bHttpClient\b|\bAuthHttpAdapter\b|from\s+['"][^'"]*infrastructure/.test(content),
      `Forbidden HTTP or infrastructure dependency in ${path}`
    );
  }
}

const interceptor = source('auth/auth.interceptor.ts');
requireCondition(
  !/\bAuthService\b|\bAuthHttpAdapter\b/.test(interceptor),
  'The auth interceptor must not depend on AuthService or AuthHttpAdapter.'
);
requireCondition(
  /\bAuthSessionPort\b/.test(interceptor),
  'The auth interceptor must use the session state contract.'
);

for (const path of [
  'choirs/choirs-api.service.ts',
  'singers/singers-api.service.ts',
  'singers/vocal-sections-api.service.ts',
  'optimization/optimization-preferences-api.service.ts'
]) {
  const content = source(path);
  requireCondition(
    /\bCsrfTokenPort\b/.test(content) && !/\bAuthService\b/.test(content),
    `${path} must depend on CsrfTokenPort, not AuthService.`
  );
}

const adapter = source('auth/infrastructure/http/auth-http.adapter.ts');
requireCondition(
  /implements\s+AuthPort,\s*CsrfTokenPort/.test(adapter),
  'AuthHttpAdapter must implement AuthPort and CsrfTokenPort.'
);

const configuration = source('app.config.ts');
for (const token of ['AuthPort', 'CsrfTokenPort', 'AuthSessionPort']) {
  requireCondition(
    new RegExp(`provide:\\s*${token}`).test(configuration),
    `Missing provider binding for ${token}.`
  );
}

console.log('Authentication dependency boundaries are valid.');
