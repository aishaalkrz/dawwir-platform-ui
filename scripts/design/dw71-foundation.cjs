const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sass = require('sass');
const root = path.resolve(__dirname, '../..');
const styles = 'libs/shared/ui/styles';
const compile = source => sass.compileString(source, { loadPaths: [root] }).css;

// Component imports must never produce global rules, even through compatibility imports.
assert.equal(compile(`@use '${styles}/abstracts' as a; @use '${styles}/abstracts' as b;`), '');
assert.equal(sass.compile(path.join(root, 'src/variables.scss')).css, '');
const probe = compile(`@use '${styles}/abstracts' as dw;
  .identity { primary: dw.$primary-color; secondary: dw.$secondry-color; public: dw.$dw-color-public-action; confirm: dw.$dw-color-confirm; font: dw.$dw-font-family; control: dw.$dw-control-lg; }
  @include dw.up(tablet) { .up { display: grid; } }
  @include dw.down(tablet) { .down { display: block; } }`);
for (const value of ['#0034A7', '#1B57AA', '#007bff', '#6F4EF6', 'Tajawal', '52px', 'min-width: 768px', 'max-width: 767.98px']) assert.ok(probe.includes(value), 'Public token/mixin compatibility: ' + value);
assert.throws(() => compile(`@use '${styles}/abstracts' as dw; @include dw.up(unknown) { .invalid { display: block; } }`), /Unknown Dawwir breakpoint/);
const css = sass.compile(path.join(root, 'src/styles.scss'), { loadPaths: [root] }).css;
assert.equal((css.match(/--dw-color-primary:/g) || []).length, 1, 'Emit the foundation theme once');
assert.equal((css.match(/\.dw-page \{/g) || []).length, 3, 'One base container and two responsive gutter enhancements');
const dropdown = sass.compile(path.join(root, 'libs/shared/ui/drop-down/app-custom-select.component.scss'), { loadPaths: [root] }).css;
assert.ok(!dropdown.includes(':root') && !dropdown.includes('.dw-page'), 'Shared control must not emit theme/layout CSS');
assert.ok(css.includes('prefers-reduced-motion: reduce'), 'Loading/focus foundation respects reduced motion');
for (const file of ['_tokens.scss', '_mixins.scss', '_abstracts.scss']) assert.ok(!fs.readFileSync(path.join(root, 'libs/shared/ui/styles', file), 'utf8').includes('@use \'index\''));
console.log('PASS: Dawwir identity/legacy aliases, CSS-free component imports, breakpoints and single global emission.');
