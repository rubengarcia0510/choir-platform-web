import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));
const appRoot = resolve(repositoryRoot, 'src/app');
const tsconfigPath = resolve(repositoryRoot, 'tsconfig.app.json');
const tsconfig = ts.readConfigFile(tsconfigPath, ts.sys.readFile);

if (tsconfig.error) {
  throw new Error(ts.flattenDiagnosticMessageText(tsconfig.error.messageText, '\n'));
}

const parsedConfig = ts.parseJsonConfigFileContent(
  tsconfig.config,
  ts.sys,
  repositoryRoot,
  undefined,
  tsconfigPath,
);

const productionFiles = [];

function collectSourceFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(path);
    } else if (path.endsWith('.ts') && !path.endsWith('.spec.ts') && !path.endsWith('.d.ts')) {
      productionFiles.push(path);
    }
  }
}

collectSourceFiles(appRoot);

const productionFileSet = new Set(productionFiles);
const importGraph = new Map(productionFiles.map((path) => [path, []]));
const componentDirectories = new Map();
const errors = [];

function relativeAppPath(path) {
  return relative(appRoot, path);
}

function appSourcePath(path) {
  if (!path || !isAbsolute(path)) {
    return null;
  }

  const normalizedPath = resolve(path);
  const relativePath = relativeAppPath(normalizedPath);
  if (
    relativePath === '' ||
    relativePath === '..' ||
    relativePath.startsWith(`..${sep}`) ||
    isAbsolute(relativePath)
  ) {
    return null;
  }

  return normalizedPath;
}

function importsFrom(sourceFile) {
  const imports = [];

  for (const statement of sourceFile.statements) {
    if (
      (ts.isImportDeclaration(statement) || ts.isExportDeclaration(statement)) &&
      statement.moduleSpecifier &&
      ts.isStringLiteral(statement.moduleSpecifier)
    ) {
      imports.push(statement.moduleSpecifier.text);
    }
  }

  function visit(node) {
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length === 1 &&
      ts.isStringLiteral(node.arguments[0])
    ) {
      imports.push(node.arguments[0].text);
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return imports;
}

function resolveAppImport(specifier, containingFile) {
  const resolution = ts.resolveModuleName(
    specifier,
    containingFile,
    parsedConfig.options,
    ts.sys,
  ).resolvedModule;
  return appSourcePath(resolution?.resolvedFileName);
}

function architectureLayer(path) {
  const segments = relativeAppPath(path).split(sep);
  const knownLayers = ['domain', 'application', 'infrastructure', 'presentation', 'state'];
  const layer = segments.find((segment) => knownLayers.includes(segment));
  if (layer) {
    return layer;
  }
  return segments[0] === 'pages' ? 'presentation' : null;
}

function featureName(path) {
  return relativeAppPath(path).split(sep)[0];
}

function componentMetadata(sourceFile) {
  for (const declaration of sourceFile.statements) {
    if (!ts.isClassDeclaration(declaration)) {
      continue;
    }

    const decorators = ts.canHaveDecorators(declaration)
      ? (ts.getDecorators(declaration) ?? [])
      : [];
    const component = decorators.find((decorator) => {
      if (!ts.isCallExpression(decorator.expression)) {
        return false;
      }
      const expression = decorator.expression.expression;
      return ts.isIdentifier(expression) && expression.text === 'Component';
    });

    if (component && ts.isCallExpression(component.expression)) {
      return component.expression.arguments[0];
    }
  }

  return null;
}

function checkComponentMetadata(sourceFile, sourcePath) {
  const metadata = componentMetadata(sourceFile);
  if (!metadata) {
    return;
  }

  if (!ts.isObjectLiteralExpression(metadata)) {
    errors.push(`${relativeAppPath(sourcePath)}: @Component metadata must be an object.`);
    return;
  }

  const properties = new Map();
  for (const property of metadata.properties) {
    if (!ts.isPropertyAssignment(property)) {
      continue;
    }
    const name = property.name;
    const key = ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : null;
    if (key) {
      properties.set(key, property.initializer);
    }
  }

  const relativeSource = relativeAppPath(sourcePath);
  if (relativeSource !== 'app.ts' && dirname(sourcePath) === appRoot) {
    errors.push(`${relativeSource}: production page/components must live in a dedicated folder.`);
  }
  if (relativeSource !== 'app.ts') {
    const directory = dirname(sourcePath);
    const filesInDirectory = componentDirectories.get(directory) ?? [];
    filesInDirectory.push(relativeSource);
    componentDirectories.set(directory, filesInDirectory);
  }

  if (properties.has('template')) {
    errors.push(`${relativeSource}: inline template is not allowed.`);
  }

  const templateUrl = properties.get('templateUrl');
  if (!templateUrl || !ts.isStringLiteral(templateUrl)) {
    errors.push(`${relativeSource}: component must use an external templateUrl.`);
  } else if (!existsSync(resolve(dirname(sourcePath), templateUrl.text))) {
    errors.push(`${relativeSource}: template file does not exist: ${templateUrl.text}.`);
  }

  if (properties.has('styles')) {
    errors.push(`${relativeSource}: inline styles are not allowed.`);
  }

  const styleUrl = properties.get('styleUrl');
  if (styleUrl) {
    if (!ts.isStringLiteral(styleUrl) || !existsSync(resolve(dirname(sourcePath), styleUrl.text))) {
      errors.push(`${relativeSource}: styleUrl must reference an existing file.`);
    }
  }

  const styleUrls = properties.get('styleUrls');
  if (styleUrls) {
    if (!ts.isArrayLiteralExpression(styleUrls)) {
      errors.push(`${relativeSource}: styleUrls must be an array of external files.`);
    } else {
      for (const item of styleUrls.elements) {
        if (!ts.isStringLiteral(item) || !existsSync(resolve(dirname(sourcePath), item.text))) {
          errors.push(`${relativeSource}: styleUrls must reference existing external files.`);
        }
      }
    }
  }
}

for (const sourcePath of productionFiles) {
  const sourceText = readFileSync(sourcePath, 'utf8');
  const sourceFile = ts.createSourceFile(
    sourcePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  checkComponentMetadata(sourceFile, sourcePath);

  for (const specifier of importsFrom(sourceFile)) {
    const targetPath = resolveAppImport(specifier, sourcePath);
    if (!targetPath || !productionFileSet.has(targetPath)) {
      continue;
    }

    importGraph.get(sourcePath).push(targetPath);
    const sourceLayer = architectureLayer(sourcePath);
    const targetLayer = architectureLayer(targetPath);
    const sourceRelative = relativeAppPath(sourcePath);
    const targetRelative = relativeAppPath(targetPath);

    if (
      sourceLayer === 'domain' &&
      ['application', 'infrastructure', 'presentation', 'state'].includes(targetLayer)
    ) {
      errors.push(`${sourceRelative}: domain cannot depend on ${targetRelative}.`);
    }

    if (
      sourceLayer === 'application' &&
      ['infrastructure', 'presentation', 'state'].includes(targetLayer)
    ) {
      errors.push(`${sourceRelative}: application cannot depend on ${targetRelative}.`);
    }

    if (
      ['infrastructure', 'state'].includes(sourceLayer) &&
      ['presentation', 'state', 'infrastructure'].includes(targetLayer) &&
      sourceLayer !== targetLayer
    ) {
      errors.push(`${sourceRelative}: ${sourceLayer} cannot depend on ${targetRelative}.`);
    }

    if (sourceLayer === 'presentation' && ['infrastructure', 'state'].includes(targetLayer)) {
      errors.push(`${sourceRelative}: presentation cannot depend on ${targetRelative}.`);
    }

    if (
      sourceRelative !== 'app.config.ts' &&
      featureName(sourcePath) !== featureName(targetPath) &&
      targetLayer === 'infrastructure'
    ) {
      errors.push(
        `${sourceRelative}: cross-feature infrastructure import is not allowed (${targetRelative}).`,
      );
    }
  }
}

const visitState = new Map();
const traversalStack = [];
const reportedCycles = new Set();

function detectCycles(sourcePath) {
  visitState.set(sourcePath, 1);
  traversalStack.push(sourcePath);

  for (const targetPath of importGraph.get(sourcePath)) {
    if (!visitState.has(targetPath)) {
      detectCycles(targetPath);
    } else if (visitState.get(targetPath) === 1) {
      const cycle = traversalStack.slice(traversalStack.indexOf(targetPath)).concat(targetPath);
      const normalizedCycle = cycle.map(relativeAppPath).join(' -> ');
      const key = [...cycle.slice(0, -1).map(relativeAppPath)].sort().join('|');
      if (!reportedCycles.has(key)) {
        reportedCycles.add(key);
        errors.push(`Circular production imports: ${normalizedCycle}.`);
      }
    }
  }

  traversalStack.pop();
  visitState.set(sourcePath, 2);
}

for (const sourcePath of productionFiles) {
  if (!visitState.has(sourcePath)) {
    detectCycles(sourcePath);
  }
}

for (const filesInDirectory of componentDirectories.values()) {
  if (filesInDirectory.length > 1) {
    errors.push(`Each production component needs its own folder: ${filesInDirectory.join(', ')}.`);
  }
}

if (errors.length > 0) {
  console.error(`Frontend architecture check failed with ${errors.length} issue(s):`);
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exitCode = 1;
} else {
  console.log(
    `Frontend architecture check passed (${productionFiles.length} production TypeScript files).`,
  );
}
