import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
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
  'choirs/infrastructure/http/vocal-sections-api.service.ts'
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

const boundedFeatures = new Set(['choirs', 'singers', 'concerts']);
const sourceRoots = new Set([
  'choirs',
  'singers',
  'concerts',
  'formations',
  'pages'
]);
for (const path of sourceFiles(appRoot)) {
  if (path.endsWith('.spec.ts')) continue;
  const sourceRelative = relative(appRoot, path);
  const sourceFeature = sourceRelative.split(sep)[0];
  if (!sourceRoots.has(sourceFeature)) continue;

  for (const specifier of imports(readFileSync(path, 'utf8'))) {
    if (!specifier.startsWith('.')) continue;
    const targetRelative = relative(
      appRoot,
      resolve(dirname(path), specifier)
    );
    const targetFeature = targetRelative.split(sep)[0];
    if (!boundedFeatures.has(targetFeature) || targetFeature === sourceFeature) {
      continue;
    }

    requireCondition(
      targetRelative.split(sep)[1] === 'public',
      `${sourceRelative} must use ${targetFeature}'s public entry point, not ${specifier}.`
    );
  }
}

const rosterPort = source('singers/application/ports/singers-roster.port.ts');
requireCondition(
  /Observable<SingersRosterState>/.test(rosterPort)
    && !/\bSignal\b|singersByChoir|loadingByChoir|errorsByChoir|SingersStore/.test(rosterPort),
  'The public roster contract must expose an observable projection, not store state.'
);

for (const path of sourceFiles(join(appRoot, 'singers', 'application'))) {
  if (path.endsWith('.spec.ts')) continue;
  const content = readFileSync(path, 'utf8');
  requireCondition(
    !imports(content).some(specifier =>
      /(?:^|\/)(?:state|infrastructure)(?:\/|$)|(?:^|\/)singers\.store(?:$|\/)/.test(specifier)
    ),
    `Singers application must not depend on state, infrastructure, or SingersStore: ${path}`
  );
}

const rosterService = source('singers/state/singers-roster.service.ts');
requireCondition(
  /extends SingersRosterPort/.test(rosterService)
    && /this\.store\.loadSingers\(choirId\)/.test(rosterService)
    && /this\.store\.refreshSingers\(choirId\)/.test(rosterService)
    && /map\(\(\{ id, displayName, voicePart, voiceSectionId \}\)/.test(rosterService),
  'The internal state adapter must implement the public projection and roster commands.'
);

const singersPublicApi = source('singers/public/index.ts');
requireCondition(
  /SingersRosterPort/.test(singersPublicApi)
    && !/SingersRosterService|SingersStore|from\s+['"][^'"]*(?:\/state|\/infrastructure)/.test(singersPublicApi),
  'The Singers public API must expose the roster contract without internal implementations.'
);

const formationsPagePath = 'pages/formations/formations.page.ts';
const formationsPage = source(formationsPagePath);
const formationsPageImports = imports(formationsPage);
requireCondition(
  formationsPageImports.includes('../../singers/public')
    && /\bSingersRosterPort\b/.test(formationsPage)
    && !formationsPageImports.some(specifier =>
      /singers\/(?:application|state|infrastructure)(?:\/|$)|singers\.store|singers-roster\.service/.test(specifier)
    )
    && !/\bSingersStore\b|\bSingersRosterService\b/.test(formationsPage),
  'Formations must consume Singers only through its public roster contract.'
);

requireCondition(
  /provide:\s*SingersRosterPort,\s*useExisting:\s*SingersRosterService/.test(configuration)
    && /inject\(SingersRosterPort\)/.test(formationsPage),
  'Formations must depend on the replaceable roster port, not its configured implementation.'
);

for (const path of [
  'choirs/choirs-api.service.ts',
  'choirs/infrastructure/http/vocal-sections-api.service.ts',
  'singers/singers-api.service.ts'
]) {
  const content = source(path);
  requireCondition(
    /implements\s+(?:ChoirsPort|VocalSectionsPort|SingersPort)/.test(content),
    `${path} must implement its application port.`
  );
}

for (const [port, service] of [
  ['ChoirsPort', 'ChoirsApiService'],
  ['VocalSectionsPort', 'ChoirVocalSectionsApiService'],
  ['SingersPort', 'SingersApiService'],
  ['SingersRosterPort', 'SingersRosterService']
]) {
  requireCondition(
    new RegExp(`provide:\\s*${port},\\s*useExisting:\\s*${service}`).test(configuration),
    `Missing application port binding for ${port}.`
  );
}

requireCondition(
  /export \{ ChoirSingersComponent \} from '..\/choir-singers\/choir-singers\.component'/.test(
    source('singers/public/index.ts')
  ),
  'ChoirSingersComponent must be exposed through the Singers public entry point.'
);

const concertsDomainRoot = join(appRoot, 'concerts', 'domain');
for (const path of sourceFiles(concertsDomainRoot)) {
  const content = readFileSync(path, 'utf8');
  requireCondition(
    !/@angular\/|@angular\/common\/http|\bHttpClient\b|\bConcert\w*Dto\b/.test(content),
    `Concerts domain must not depend on frameworks, HTTP, or DTOs: ${path}`
  );
  requireCondition(
    !imports(content).some(specifier =>
      /(?:^|\/)(?:application|infrastructure)(?:\/|$)/.test(specifier)
    ),
    `Concerts domain must not depend on application or infrastructure: ${path}`
  );
}

const concertsPort = source('concerts/application/ports/concerts.port.ts');
requireCondition(
  /listConcerts\(choirId: number\)/.test(concertsPort)
    && /listConcertRepertoire\(/.test(concertsPort)
    && /Observable<Concert\[\]>/.test(concertsPort)
    && /Observable<ConcertRepertoireEntry\[\]>/.test(concertsPort)
    && !/@angular\/common\/http|\bHttpClient\b|Dto\b/.test(concertsPort),
  'ConcertsPort must expose domain queries without HTTP or DTO details.'
);

for (const path of sourceFiles(join(appRoot, 'concerts', 'application'))) {
  if (path.endsWith('.spec.ts')) continue;
  const content = readFileSync(path, 'utf8');
  requireCondition(
    !/@angular\/common\/http|\bHttpClient\b|\bConcert\w*Dto\b/.test(content)
      && !imports(content).some(specifier =>
        /(?:^|\/)infrastructure(?:\/|$)/.test(specifier)
      ),
    `Concerts application must not depend on HTTP, DTOs, or infrastructure: ${path}`
  );
}

const concertsAdapter = source('concerts/infrastructure/http/concerts-http.adapter.ts');
requireCondition(
  /implements ConcertsPort/.test(concertsAdapter)
    && /\/api\/choirs\/\$\{choirId\}\/concerts/.test(concertsAdapter)
    && /\/api\/choirs\/\$\{choirId\}\/concerts\/\$\{concertId\}\/repertoire/.test(concertsAdapter),
  'The Concerts HTTP adapter must implement the port and existing endpoints.'
);

const concertsPublicApi = source('concerts/public/index.ts');
requireCondition(
  /ConcertsPort/.test(concertsPublicApi)
    && /ConcertRepertoireEntry/.test(concertsPublicApi)
    && /Concert/.test(concertsPublicApi)
    && !/ConcertsHttpAdapter|ConcertDto|ConcertRepertoireEntryDto|infrastructure/.test(concertsPublicApi),
  'Concerts public API must export only contracts and domain models.'
);

const formationDraftModel = source('formations/domain/formation-draft.model.ts');
requireCondition(
  !/export interface Concert(?:RepertoireEntry)?\b/.test(formationDraftModel),
  'Concert and repertoire domain models must be owned by Concerts, not Formations.'
);

const formationDraftsAdapter = source('formations/infrastructure/http/formations-http.adapter.ts');
requireCondition(
  !/\bConcert(?:RepertoireEntry)?\b|listConcerts|listConcertRepertoire/.test(formationDraftsAdapter),
  'Formations HTTP adapter must not own concert or repertoire operations.'
);

requireCondition(
  formationsPageImports.includes('../../concerts/public')
    && /\bConcertsPort\b/.test(formationsPage)
    && !formationsPageImports.some(specifier =>
      /concerts\/(?:application|domain|infrastructure)(?:\/|$)|concerts-http\.adapter|concerts\.dto/.test(specifier)
    )
    && !/\bConcertsHttpAdapter\b|\bConcertDto\b|\bConcertRepertoireEntryDto\b/.test(formationsPage),
  'Formations must consume concert and repertoire types only through concerts/public.'
);

requireCondition(
  /provide:\s*ConcertsPort,\s*useExisting:\s*ConcertsHttpAdapter/.test(configuration),
  'ConcertsPort must be bound to the HTTP adapter in the composition root.'
);

const concertsRoutes = source('app.routes.ts');
requireCondition(
  /path:\s*'conciertos'[\s\S]*?pages\/concerts\/concerts\.page/.test(concertsRoutes),
  'The existing concerts route must remain connected to its page.'
);

const formationsDomainRoot = join(appRoot, 'formations', 'domain');
for (const path of sourceFiles(formationsDomainRoot)) {
  const content = readFileSync(path, 'utf8');
  requireCondition(
    !/@angular\/|@angular\/common\/http|\bHttpClient\b|\bFormation\w*Dto\b/.test(content),
    `Formations domain must not depend on frameworks, HTTP, or DTOs: ${path}`
  );
  requireCondition(
    !imports(content).some(specifier =>
      /(?:^|\/)(?:application|infrastructure)(?:\/|$)/.test(specifier)
    ),
    `Formations domain must not depend on application or infrastructure: ${path}`
  );
}

for (const path of sourceFiles(join(appRoot, 'formations', 'application'))) {
  if (path.endsWith('.spec.ts')) continue;
  const content = readFileSync(path, 'utf8');
  requireCondition(
    !/@angular\/common\/http|\bHttpClient\b|\bFormationsHttpAdapter\b/.test(content)
      && !imports(content).some(specifier =>
        /(?:^|\/)infrastructure(?:\/|$)/.test(specifier)
      ),
    `Formations application must not depend on HTTP or infrastructure: ${path}`
  );
}

const formationsAdapter = source('formations/infrastructure/http/formations-http.adapter.ts');
requireCondition(
  /implements[\s\S]*FormationDraftsPort[\s\S]*FormationPositionsPort[\s\S]*FormationPositionLocksPort/.test(formationsAdapter),
  'Formations HTTP adapter must implement the draft, position, and lock ports.'
);

requireCondition(
  !/@angular\/common\/http|\bHttpClient\b|FormationsHttpAdapter|ConcertsHttpAdapter|SingersApiService|SingersStore/.test(formationsPage)
    && formationsPage.includes('../../concerts/public')
    && formationsPage.includes('../../singers/public')
    && /\binject\(FormationDraftsPort\)/.test(formationsPage)
    && /\binject\(CreateFormationUseCase\)/.test(formationsPage)
    && /\binject\(SaveFormationPositionsUseCase\)/.test(formationsPage)
    && /\binject\(ChangeFormationPositionLockUseCase\)/.test(formationsPage)
    && !/\binject\(FormationPositionsPort\)/.test(formationsPage)
    && !/\bFormationDraftsService\b|\bFormationPositionsService\b|\bFormationPositionLocksService\b/.test(formationsPage)
    && !/createFormationName\(\)\.trim\(\)|draft\.positions\.find/.test(formationsPage),
  'FormationsPage must keep presentation coordination while delegating formation rules to use cases.'
);

const transitionsDomainRoot = join(appRoot, 'transitions', 'domain');
for (const path of sourceFiles(transitionsDomainRoot)) {
  const content = readFileSync(path, 'utf8');
  requireCondition(
    !/@angular\/|@angular\/common\/http|\bHttpClient\b|\bTransition\w*Dto\b/.test(content),
    `Transitions domain must not depend on frameworks, HTTP, or DTOs: ${path}`
  );
  requireCondition(
    !imports(content).some(specifier =>
      /(?:^|\/)(?:application|infrastructure|presentation)(?:\/|$)/.test(specifier)
    ),
    `Transitions domain must not depend on application, infrastructure, or presentation: ${path}`
  );
}

for (const path of sourceFiles(join(appRoot, 'transitions', 'application'))) {
  if (path.endsWith('.spec.ts')) continue;
  const content = readFileSync(path, 'utf8');
  requireCondition(
    !/@angular\/common\/http|\bHttpClient\b|\bTransitionsHttpAdapter\b/.test(content)
      && !imports(content).some(specifier =>
        /(?:^|\/)(?:infrastructure|presentation)(?:\/|$)/.test(specifier)
      ),
    `Transitions application must depend on ports and domain, not adapters or presentation: ${path}`
  );
}

const transitionsAdapter = source('transitions/infrastructure/http/transitions-http.adapter.ts');
requireCondition(
  /implements\s+TransitionsPort/.test(transitionsAdapter)
    && /\/api\/choirs\/\$\{choirId\}\/transitions/.test(transitionsAdapter)
    && /\/api\/choirs\/\$\{choirId\}\/transitions\/\$\{transitionId\}\/versions/.test(transitionsAdapter)
    && /\/versions\/\$\{transitionVersionId\}\/alternatives/.test(transitionsAdapter)
    && /params:\s*\{\s*concertId\s*\}/.test(transitionsAdapter),
  'Transitions HTTP adapter must implement the port and preserve all current endpoints and parameters.'
);

for (const path of sourceFiles(join(appRoot, 'transitions', 'presentation'))) {
  if (path.endsWith('.spec.ts')) continue;
  const content = readFileSync(path, 'utf8');
  requireCondition(
    !/@angular\/common\/http|\bHttpClient\b|TransitionsHttpAdapter|TransitionsApiService/.test(content)
      && !imports(content).some(specifier =>
        /(?:^|\/)infrastructure(?:\/|$)/.test(specifier)
      ),
    `Transitions presentation must not depend on HTTP infrastructure: ${path}`
  );
}

const transitionsPublicApi = source('transitions/public/index.ts');
requireCondition(
  /TransitionSelectionComponent/.test(transitionsPublicApi)
    && /TransitionSummary/.test(transitionsPublicApi)
    && /TransitionVersion/.test(transitionsPublicApi)
    && /TransitionAlternativeRankingResult/.test(transitionsPublicApi)
    && !/TransitionsHttpAdapter|TransitionsApiService|infrastructure/.test(transitionsPublicApi),
  'Transitions public API must expose presentation and domain contracts without adapters.'
);

requireCondition(
  formationsPageImports.includes('../../transitions/public')
    && /TransitionSelectionComponent/.test(formationsPage)
    && !/TransitionsApiService|TransitionsHttpAdapter|ListTransitionsUseCase|ListTransitionVersionsUseCase|ListTransitionAlternativesUseCase/.test(formationsPage)
    && !formationsPageImports.some(specifier =>
      /transitions\/(?:application|domain|infrastructure|presentation)(?:\/|$)/.test(specifier)
    ),
  'FormationsPage must embed Transitions through its public entry point, without owning its selection flow.'
);

const transitionsPort = source('transitions/application/ports/transitions.port.ts');
requireCondition(
  /listTransitions\(choirId: number\)/.test(transitionsPort)
    && /listVersions\(/.test(transitionsPort)
    && /listAlternatives\(/.test(transitionsPort)
    && /Observable</.test(transitionsPort)
    && !/@angular\/common\/http|\bHttpClient\b|Dto\b/.test(transitionsPort),
  'TransitionsPort must expose its queries without HTTP or DTO details.'
);

for (const [port, adapter] of [
  ['TransitionsPort', 'TransitionsHttpAdapter'],
  ['OptimizationPreferencesPort', 'OptimizationPreferencesHttpAdapter']
]) {
  requireCondition(
    new RegExp(`provide:\\s*${port},\\s*useExisting:\\s*${adapter}`).test(configuration),
    `Missing application port binding for ${port}.`
  );
}

const optimizationPreferencesComponent = source(
  'optimization/optimization-preferences/optimization-preferences.component.ts'
);
requireCondition(
  /inject\(OptimizationPreferencesPort\)/.test(optimizationPreferencesComponent)
    && !/OptimizationPreferencesApiService|OptimizationPreferencesHttpAdapter|HttpClient/.test(optimizationPreferencesComponent),
  'OptimizationPreferencesComponent must depend on its application port, not HTTP.'
);

const optimizationPreferencesPort = source(
  'formations/application/ports/optimization-preferences.port.ts'
);
requireCondition(
  /get\(choirId: number, concertId: number\)/.test(optimizationPreferencesPort)
    && /update\(/.test(optimizationPreferencesPort)
    && /Observable<OptimizationPreferences>/.test(optimizationPreferencesPort)
    && !/@angular\/common\/http|\bHttpClient\b/.test(optimizationPreferencesPort),
  'OptimizationPreferencesPort must expose editable preference operations without HTTP.'
);

const optimizationPreferencesAdapter = source(
  'formations/infrastructure/http/optimization-preferences-http.adapter.ts'
);
requireCondition(
  /implements\s+OptimizationPreferencesPort/.test(optimizationPreferencesAdapter)
    && /\/api\/choirs\/\$\{choirId\}\/concerts\/\$\{concertId\}\/optimization-preferences/.test(optimizationPreferencesAdapter)
    && /getCsrfToken\(\)/.test(optimizationPreferencesAdapter)
    && /X-CSRF-TOKEN/.test(optimizationPreferencesAdapter)
    && /withCredentials:\s*true/.test(optimizationPreferencesAdapter),
  'Optimization preferences HTTP adapter must preserve the endpoint, CSRF header, and credentials.'
);

const optimizationPreferencesModel = source('optimization/optimization-preferences.model.ts');
const transitionDomainModel = source('transitions/domain/transition.model.ts');
requireCondition(
  /export interface OptimizationPreferences\b/.test(optimizationPreferencesModel)
    && /export interface OptimizationPreferencesSnapshot\b/.test(transitionDomainModel)
    && /preferences:\s*OptimizationPreferencesSnapshot/.test(transitionDomainModel),
  'Editable preferences and ranking snapshots must remain separate contracts in their owning features.'
);

for (const [port, adapter] of [
  ['FormationDraftsPort', 'FormationsHttpAdapter'],
  ['FormationPositionsPort', 'FormationsHttpAdapter'],
  ['FormationPositionLocksPort', 'FormationsHttpAdapter']
]) {
  requireCondition(
    new RegExp(`provide:\\s*${port},\\s*useExisting:\\s*${adapter}`).test(configuration),
    `Missing HTTP adapter binding for ${port}.`
  );
}

console.log('Authentication and feature boundaries are valid.');
