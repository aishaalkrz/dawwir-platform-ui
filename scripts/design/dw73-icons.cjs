const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const directory = path.resolve('libs/shared/ui/icons');
const cache = new Map();
const input = value => () => value;
input.required = () => () => undefined;
function load(file) {
 const absolute = path.resolve(directory, file + '.ts');
 if (cache.has(absolute)) return cache.get(absolute);
 const source = fs.readFileSync(absolute, 'utf8');
 const exports = {}; cache.set(absolute, exports);
 const requireLocal = name => name === '@angular/core' ? {
  Component: () => value => value, Injectable: () => value => value, afterRenderEffect: () => undefined, signal: value => {const result=()=>value;result.set=next=>value=next;return result;}, ChangeDetectionStrategy: {OnPush: 'OnPush'},
  input, computed: value => value, inject: () => ({baseURI: 'https://example.invalid/dawwir/'}),
 } : name === '@angular/common' ? {DOCUMENT: {}} : load(name);
 new Function('exports', 'require', ts.transpileModule(source, {compilerOptions: {module: ts.ModuleKind.CommonJS, experimentalDecorators:true}}).outputText)(exports, requireLocal);
 return exports;
}
const {ICONS, ICON_NAMES} = load('icons');
const {ICON_SIZES} = load('icon.models');
const {ICON_COLORS} = load('icon-colors');
const {IconComponent} = load('icon.component');
const icon = new IconComponent();
for (const name of ICON_NAMES) {
 icon.name = () => name;
 assert.equal(icon.mask(), `url("https://example.invalid/dawwir/icons/ui/${name}.svg")`);
 assert.ok(fs.existsSync(path.join('public', ICONS[name])));
}
for(const size of Object.keys(ICON_SIZES)) {icon.size=()=>size; assert.equal(icon.resolvedSize(),ICON_SIZES[size]); icon.mobileSize=()=>size;assert.equal(icon.resolvedMobileSize(),ICON_SIZES[size]);}
icon.size=()=>24;icon.mobileSize=()=>null;assert.equal(icon.resolvedSize(),'24px');assert.equal(icon.resolvedMobileSize(),'24px');
icon.size=()=>'1.5em';assert.equal(icon.resolvedSize(),'1.5em');
for(const color of Object.keys(ICON_COLORS)){icon.color=()=>color;assert.equal(icon.resolvedColor(),ICON_COLORS[color]);}
for(const name of ['../../external.svg','__proto__','constructor','https://example.invalid/icon.svg']){icon.name=()=>name;assert.equal(icon.mask(),'none');}
icon.name=()=>'chevronLeft';assert.equal(icon.directional(),true);icon.name=()=>'search';assert.equal(icon.directional(),false);
const renderer=fs.readFileSync(path.join(directory,'icon.component.ts'),'utf8');
assert.ok(!/innerHTML|bypassSecurityTrust/.test(renderer));assert.ok(renderer.includes("ariaLabel() ? null : 'true'"));
assert.ok(!Object.values(ICONS).some(value=>value.includes('<svg')));
console.log(`PASS: ${ICON_NAMES.length} safe icon paths, ${Object.keys(ICON_SIZES).length} source sizes, ${Object.keys(ICON_COLORS).length} semantic colors, mobile/custom dimensions and fail-closed unknown names.`);
