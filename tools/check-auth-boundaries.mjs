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

function imports(content) {
  return Array.from(content.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g), match => match[1]);
}

function requireCondition(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

const coreAuthPaths = [
  join(appRoot, 'auth', 'domain'),
  join(appRoot, 'auth', 'application'),
  join(appRoot, 'core', 'security')
];

const authDomainRoot = join(appRoot, 'auth', 'domain');
for (const path of sourceFiles(authDomainRoot)) {
  const content = readFileSync(path, 'utf8');
  requireCondition(
    !/@angular\/|@angular\/common\/http|\bHttpClient\b/.test(content),
    `Forbidden framework or HTTP dependency in auth domain file ${path}`
  );
  requireCondition(
    !imports(content).some(specifier =>
      /(?:^|\/)(?:application|infrastructure|state)(?:\/|$)/.test(specifier)
    ),
    `Auth domain must not depend on application, infrastructure, or state: ${path}`
  );
}

for (const directory of coreAuthPaths) {
  for (const path of sourceFiles(directory)) {
    const content = readFileSync(path, 'utf8');
    requireCondition(
      !/@angular\/common\/http|\bHttpClient\b|\bAuthHttpAdapter\b|from\s+['"][^'"]*infrastructure/.test(content),
      `Forbidden HTTP or infrastructure dependency in ${path}`
    );
    if (directory.endsWith(join('auth', 'application'))) {
      requireCondition(
        !imports(content).some(specifier =>
          /(?:^|\/)(?:infrastructure|state)(?:\/|$)/.test(specifier)
        ),
        `Auth application must not depend on infrastructure or state: ${path}`
      );
    }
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

const sessionPort = source('auth/application/ports/auth-session.port.ts');
requireCondition(
  /\bObservable</.test(sessionPort)
    && !/@angular\/core|\bSignal\b/.test(sessionPort),
  'The auth session port must use framework-independent observable state.'
);

for (const path of [
  'choirs/choirs-api.service.ts',
  'singers/singers-api.service.ts',
  'choirs/infrastructure/http/vocal-sections-api.service.ts',
  'optimization/optimization-preferences-api.service.ts'
]) {
  const content = source(path);
  requireCondition(
    /from\s+['"][^'"]*core\/security\/csrf-token\.port['"]/.test(content)
      && !/\bAuthService\b/.test(content),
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

for (const path of [
  'choirs/choirs-api.service.ts',
  'choirs/infrastructure/http/vocal-sections-api.service.ts',
  'singers/singers-api.service.ts'
]) {
  const content = source(path);
  requireCondition(
    /from\s+['"][^'"]*core\/security\/csrf-token\.port['"]/.test(content),
    `${path} must depend on CsrfTokenPort`
  );
}

const forbiddenPresentationImports = [
  /ChoirsApiService/,
  /SingersApiService/,
  /VocalSectionsApiService/,
  /ChoirVocalSectionsApiService/,
  /SingersStore/,
  /@angular\/common\/http/,
  /\bHttpClient\b/
];

for (const path of sourceFiles(join(appRoot, 'pages'))) {
  const content = readFileSync(path, 'utf8');
  if (!path.endsWith('.html') && !path.endsWith('.spec.ts')) {
    for (const pattern of forbiddenPresentationImports) {
      requireCondition(
        !pattern.test(content),
        `Presentation page must not depend on infrastructure/state: ${path}`
      );
    }
  }
}

for (const path of [
  'singers/choir-singers/choir-singers.component.ts',
  'pages/choir/choir.page.ts',
  'pages/formations/formations.page.ts',
  'formations/formation-stage.mapper.ts'
]) {
  const content = source(path);
  requireCondition(
    !/(?:choirs-api\.service|singers-api\.service|vocal-sections-api\.service|singers\.store|\/singers\/singer\.model|\/choirs\/choir\.model|\/singers\/vocal-section\.model)/.test(content),
    `Forbidden direct cross-feature or infrastructure dependency: ${path}`
  );
}

requireCondition(
  /export \{ ChoirSingersComponent \} from '..\/choir-singers\/choir-singers\.component'/.test(
    source('singers/public/index.ts')
  ),
  'ChoirSingersComponent must be exposed through the Singers public entry point.'
);

console.log('Authentication dependency boundaries are valid.');
