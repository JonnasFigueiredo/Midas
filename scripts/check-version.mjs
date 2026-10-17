import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const pkg = JSON.parse(read('tests/package.json'));
const lock = JSON.parse(read('tests/package-lock.json'));
const pom = read('api/pom.xml').replace(/<parent>[\s\S]*?<\/parent>/, '');
const api = pom.match(/<version>([^<]+)<\/version>/)?.[1];
const changelog = read('CHANGELOG.md').match(/^## \[([0-9]+\.[0-9]+\.[0-9]+)\]/m)?.[1];
if (![api, lock.version, lock.packages[''].version, changelog].every(v => v === pkg.version)) {
  throw new Error('Version mismatch between API, tests, lockfile and CHANGELOG');
}
console.log(`Product version: ${pkg.version}`);
