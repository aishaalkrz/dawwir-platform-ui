// Run the actual reference showcase in a temporary workspace; never build in the source repository.
// Usage: node scripts/design/dw721-reference.cjs <Almohtaref frontend root>
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const source = path.resolve(process.argv[2] || '');
if (!process.argv[2] || !fs.existsSync(path.join(source, 'libs/shared/src/lib/ui/dropdown/dropdown.component.ts'))) {
  throw new Error('Provide the existing Almohtaref frontend root. No packages will be installed.');
}
const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'dawwir-dropdown-reference-'));
for (const directory of ['libs', 'admin-dashboard/src', 'admin-dashboard/public']) {
  fs.cpSync(path.join(source, directory), path.join(workspace, directory), { recursive: true,
    filter: file => !['node_modules', '.git', 'dist', 'tmp', '.angular'].includes(path.basename(file)) && !/\.md$|^\.env/i.test(path.basename(file)) });
}
fs.copyFileSync(path.join(source, 'package.json'), path.join(workspace, 'package.json'));
const base = JSON.parse(fs.readFileSync(path.join(source, 'tsconfig.base.json'), 'utf8'));
delete base.compilerOptions.baseUrl;
for (const [name, values] of Object.entries(base.compilerOptions.paths || {})) base.compilerOptions.paths[name] = values.map(value => value.startsWith('.') ? value : './' + value);
fs.writeFileSync(path.join(workspace, 'tsconfig.base.json'), JSON.stringify(base));
fs.symlinkSync(path.join(source, 'node_modules'), path.join(workspace, 'node_modules'), 'junction');
fs.writeFileSync(path.join(workspace, 'main.ts'), `import {bootstrapApplication} from '@angular/platform-browser';
import {provideTranslateService} from '@ngx-translate/core';
import {DropdownShowcaseComponent} from './admin-dashboard/src/ui-kit/dropdown-showcase/dropdown-showcase.component';
bootstrapApplication(DropdownShowcaseComponent,{providers:[provideTranslateService()]});`);
fs.writeFileSync(path.join(workspace, 'index.html'), '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><app-dropdown-showcase></app-dropdown-showcase></body></html>');
fs.writeFileSync(path.join(workspace, 'tsconfig.json'), JSON.stringify({ extends: './tsconfig.base.json', compilerOptions: { outDir: './out', types: [] }, files: ['main.ts'], angularCompilerOptions: { strictTemplates: true } }));
const options = { browser: 'main.ts', index: 'index.html', tsConfig: 'tsconfig.json', styles: ['admin-dashboard/src/styles.scss'], assets: [{ glob: '**/*', input: 'admin-dashboard/public', output: '/' }], stylePreprocessorOptions: { includePaths: ['libs/shared/src/styles'] }, outputPath: 'dist', optimization: false, sourceMap: true };
fs.writeFileSync(path.join(workspace, 'angular.json'), JSON.stringify({ version: 1, projects: { reference: { projectType: 'application', root: '', sourceRoot: '.', architect: { build: { builder: '@angular/build:application', options }, serve: { builder: '@angular/build:dev-server', options: { buildTarget: 'reference:build' } } } } } }));
const child = spawn(process.execPath, [path.join(source, 'node_modules/@angular/cli/bin/ng.js'), 'serve', 'reference', '--host=127.0.0.1', '--port=4317'], { cwd: workspace, stdio: 'inherit', windowsHide: true });
process.on('SIGINT', () => child.kill('SIGINT'));
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code || 0; });
