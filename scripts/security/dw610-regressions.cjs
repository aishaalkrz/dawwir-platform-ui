const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const ts = require(path.join(root, 'node_modules/typescript'));
const rx = require(path.join(root, 'node_modules/rxjs'));
function load(file, dependencies) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true }
  }).outputText;
  vm.runInNewContext(code, { exports, URL, require: name => dependencies[name] || {} });
  return exports;
}
const assets = load('src/environments/environment.ts', {});
assert.equal(assets.fileUrl(null), 'icons/user.svg');
assert.equal(assets.fileUrl(assets.fileUrl(null)), 'icons/user.svg', 'double image normalization stays frontend-owned');
assert.equal(assets.fileUrl('/icons/building.svg'), 'icons/building.svg');
assert.equal(assets.fileUrl('icons/building.svg'), 'icons/building.svg');
assert.equal(assets.fileUrl(null, 'icons/building.svg'), 'icons/building.svg');
const apiOrigin = new URL(assets.environment.apiBase).origin;
assert.equal(assets.fileUrl(apiOrigin + '/icons/user.svg'), 'icons/user.svg');
assert.equal(assets.fileUrl('/uploads/synthetic.png'), apiOrigin + '/uploads/synthetic.png');
assert.equal(assets.fileUrl('https://images.example.invalid/synthetic.png'), 'https://images.example.invalid/synthetic.png');
let writes = 0, src = 'https://images.example.invalid/missing.png';
const image = { ownerDocument: { baseURI: 'https://frontend.example.invalid/subpath/' },
  get src() { return src; }, set src(value) { src = value; writes++; } };
assets.setImageFallback({ target: image });
assets.setImageFallback({ target: image });
assert.equal(src, 'https://frontend.example.invalid/subpath/icons/user.svg');
assert.equal(writes, 1, 'a failing fallback is not assigned repeatedly');

let response = rx.of([{ isRead: false }, { isRead: false }]), request;
class HttpParams { set(key, value) { this[key] = value; return this; } }
const http = { get(url, options) { request = { url, options }; return response; } };
const { NotificationsApiService } = load('src/app/services/notifications.api.service.ts', {
  '@angular/core': { Injectable: () => type => type, inject: () => http },
  '@angular/common/http': { HttpParams }, rxjs: rx,
  'src/environments/environment': { environment: { apiBase: 'https://api.example.invalid/api' } },
});
const service = new NotificationsApiService();
service.loadUnreadCount().subscribe(count => assert.equal(count, 2));
assert.equal(request.url, 'https://api.example.invalid/api/notifications');
assert.equal(request.options.params.onlyUnread, 'true');
assert.equal(service.unreadCount$.value, 2);
response = rx.throwError(() => ({ status: 404 }));
let rejected = false;
service.loadUnreadCount().subscribe({ next() { assert.fail('404 was replaced by a count'); }, error(error) { rejected = error.status === 404; } });
assert.equal(rejected, true); assert.equal(service.unreadCount$.value, 2);
response = rx.of({ data: [] }); rejected = false;
service.loadUnreadCount().subscribe({ next() { assert.fail('malformed response was accepted'); }, error() { rejected = true; } });
assert.equal(rejected, true); assert.equal(service.unreadCount$.value, 2);

for (const file of [
  'src/app/pages/notifications/notifications.component.ts',
  'src/app/pages/company-home/company-dashboard/orders/company-orders.component.ts',
  'src/app/pages/user-home/user-dashboard/control-panel/user-control-panel.component.ts',
]) {
  const source = ts.createSourceFile(file, fs.readFileSync(path.join(root, file), 'utf8'), ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(source) === 'toObservable') {
      let parent = node.parent;
      while (parent && !ts.isPropertyDeclaration(parent) && !ts.isMethodDeclaration(parent)) parent = parent.parent;
      assert.ok(parent && ts.isPropertyDeclaration(parent), 'signal bridge must be created during field initialization');
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
console.log('PASS: frontend asset ownership/base paths/fallback guard, real unread-list contract and error propagation, lifecycle bridge contexts.');
