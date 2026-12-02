// Local quality gate: one command that checks the source and runs every test.
//
//   node scripts/check.ts        (or: node --run check)
//
// Uses only Node built-ins. It is NOT a TypeScript type check: no compiler is installed,
// so type errors (for example `const n: number = 'x'`) are not detected. See README.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { appDir } from '../src/config.ts';

const failures: string[] = [];
const rel = (file: string) => relative(appDir, file).replaceAll('\\', '/');

function filesIn(dir: string, ext: string): string[] {
  return readdirSync(join(appDir, dir), { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith(ext))
    .map((name) => join(appDir, dir, name))
    .sort();
}

/** Returns the first error line of a failed `node --check`, or null if it passed. */
function checkError(result: { status: number | null; stderr: string }): string | null {
  return result.status === 0 ? null : (result.stderr.split('\n').find((l) => l.includes('Error')) ?? result.stderr).trim();
}

/** Parses module source with V8 (as an ES module) without running it. */
function v8SyntaxError(source: string): string | null {
  return checkError(spawnSync(process.execPath, ['--check', '--input-type=module'], { input: source, encoding: 'utf8' }));
}

// 1. TypeScript syntax: parse every .ts file (Node's strip-only parser rejects invalid syntax and
//    non-erasable TypeScript such as enums), then parse the stripped output with V8.
const tsFiles = [...filesIn('src', '.ts'), ...filesIn('scripts', '.ts'), ...filesIn('test', '.ts')];
for (const file of tsFiles) {
  let js: string;
  try {
    js = stripTypeScriptTypes(readFileSync(file, 'utf8'));
  } catch (error) {
    failures.push(`syntax  ${rel(file)}: ${(error as Error).message.split('\n')[0]}`);
    continue;
  }
  const err = v8SyntaxError(js);
  if (err) failures.push(`syntax  ${rel(file)}: ${err}`);
}

// 2. Browser JavaScript syntax (public/*.js is a classic script).
const jsFiles = filesIn('public', '.js');
for (const file of jsFiles) {
  const err = checkError(spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' }));
  if (err) failures.push(`syntax  ${rel(file)}: ${err}`);
}
console.log(`Syntax check: ${tsFiles.length} TypeScript + ${jsFiles.length} JavaScript files`);

// 3. Module loading: import each library module in src/ so missing files or missing named
//    exports fail here. Entry points with side effects (src/server.ts, scripts/) are not run.
const libraryModules = filesIn('src', '.ts').filter((file) => rel(file) !== 'src/server.ts');
for (const file of libraryModules) {
  try {
    await import(pathToFileURL(file).href);
  } catch (error) {
    failures.push(`import  ${rel(file)}: ${(error as Error).message.split('\n')[0]}`);
  }
}
console.log(`Module load check: ${libraryModules.length} modules in src/ (server.ts not started)`);

if (failures.length > 0) {
  console.error(`\nQUALITY GATE FAILED (${failures.length} problem(s)):`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}

// 4. Full automated test suite.
console.log('Running tests: node --test "test/**/*.test.ts"\n');
const tests = spawnSync(process.execPath, ['--test', 'test/**/*.test.ts'], { cwd: appDir, stdio: 'inherit' });
if (tests.status !== 0) {
  console.error('\nQUALITY GATE FAILED: tests failed.');
  process.exit(1);
}

console.log('\nQUALITY GATE PASSED (syntax + module load + tests). TypeScript types were NOT checked.');
