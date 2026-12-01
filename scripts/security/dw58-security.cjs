const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const ts = require(path.join(root, 'node_modules/typescript'));
const source = f => fs.readFileSync(path.join(root, f), 'utf8');
const compile = text => ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true } }).outputText;
let checks = 0;
function check(condition, label) { assert.ok(condition, label); checks++; }
const environment = { apiBase: 'https://localhost:7160/api' };
const document = { baseURI: 'http://localhost:4200/' };
let local = 'synthetic-test-value', session = null;
const sandbox = { exports: {}, URL, document,
  localStorage: { getItem: () => local }, sessionStorage: { getItem: () => session },
  require: () => ({ environment }) };
vm.runInNewContext(compile(source('libs/data-access/auth/auth.interceptor.ts')), sandbox);
const interceptor = sandbox.exports.authInterceptor;
function request(url) { return { url, headers: {}, clone({ setHeaders }) { return { ...this, headers: setHeaders }; } }; }
function sent(url) { return interceptor(request(url), value => value); }
function authorized(url, expected) { check(Boolean(sent(url).headers.Authorization) === expected, 'URL trust boundary failed'); }
for (const url of ['https://localhost:7160/api/jobs', 'https://LOCALHOST:7160/api', 'https://localhost:7160/api/resumes/profile/42?download=1']) authorized(url, true);
for (const url of ['//localhost:7160/api/orders', 'https://outside.invalid/api/jobs', '//outside.invalid/api/jobs', 'https://localhost:7160.outside.invalid/api/jobs',
 'https://localhost:7161/api/jobs', 'http://localhost:7160/api/jobs', 'https://localhost:7160/api-evil/jobs',
 'https://localhost:7160/apis/jobs', 'https://localhost:7160/other/api/jobs', 'https://localhost:7160/api/../uploads/a',
 'https://localhost:7160/api/%2e%2e/uploads/a', 'https://localhost:7160/api%2fjobs', 'https://localhost:7160/api/%5cjobs',
 'https://localhost:7160@outside.invalid/api/jobs', 'https://user@localhost:7160/api/jobs', 'https://[invalid', '/api/jobs',
 'https://localhost:7160/uploads/resumes/a', 'javascript:alert(1)']) authorized(url, false);
for (const endpoint of ['login','register-user','register-company','forgot-password','reset-password']) {
 authorized(`https://localhost:7160/api/auth/${endpoint}?q=1`, false);
 authorized(`https://localhost:7160/api/auth/${endpoint}/`, false);
}
authorized('https://localhost:7160/api/auth/deactivate', true);
environment.apiBase = '/api/';
for (const url of ['/api/jobs', 'api/jobs', 'http://localhost:4200/api/jobs', '/api/resumes/application/42']) authorized(url, true);
authorized('/api-misleading/jobs', false);
authorized('//outside.invalid/api/jobs', false);
authorized('/api/auth/login', false);
document.baseURI = 'https://production.invalid/portal/'; environment.apiBase = 'api';
for (const url of ['api/jobs', '/portal/api/jobs', 'https://production.invalid/portal/api/jobs']) authorized(url, true);
authorized('/api/jobs', false); authorized('/portal/api-other/jobs', false);
environment.apiBase = 'https://api.production.invalid/v2/api/';
authorized('https://api.production.invalid/v2/api/jobs', true);
authorized('https://api.production.invalid/v2/api/auth/login', false);
authorized('https://api.production.invalid/api/jobs', false);
authorized('https://api.production.invalid/v2/api-evil/jobs', false);
for (const invalid of ['https://[invalid', 'javascript:invalid', 'https://api.production.invalid/v2/api?x=1']) {
 environment.apiBase = invalid; authorized('https://api.production.invalid/v2/api/jobs', false);
}
environment.apiBase = '/api'; document.baseURI = 'https://production.invalid/';
local = null; session = 'synthetic-session-value';
check(sent('/api/jobs').headers.Authorization === 'Bearer synthetic-session-value', 'session storage fallback');
local = 'synthetic-local-value'; check(sent('/api/jobs').headers.Authorization === 'Bearer synthetic-local-value', 'remember-me precedence');
for (const value of ['undefined','null','', '   ']) { local = value; authorized('/api/jobs', false); }
local = null; session = null; authorized('/api/jobs', false);
local = 'synthetic-test-value';
let calls = 0;
try { interceptor(request('https://outside.invalid/api/jobs'), () => { calls++; throw Error('synthetic downstream'); }); } catch {}
check(calls === 1, 'downstream exceptions must not duplicate requests');

// Execute the actual component method with a DOM harness that forbids innerHTML.
const component = source('src/app/pages/admin-dashboard/control-panel/list-companies/list-companies.component.ts');
const tree = ts.createSourceFile('component.ts', component, ts.ScriptTarget.Latest, true);
let method;
function walk(node) { if (ts.isMethodDeclaration(node) && node.name.getText(tree) === 'onImgError') method = node; ts.forEachChild(node, walk); }
walk(tree); assert.ok(method);
let initial = 'Nawa Digital', child;
const parent = { closest: () => ({ querySelector: () => ({ textContent: initial }) }), replaceChildren: node => { child = node; },
 set innerHTML(_) { throw Error('unsafe HTML sink'); } };
const dom = { createElement: tag => ({ tag, textContent: '' }) };
const domContext = { document: dom, exports: {} };
vm.runInNewContext(compile(`export class Harness { ${method.getText(tree)} }`), domContext);
for (const name of ['Nawa Digital', '<img src=x onerror=alert(1)>', '', 'شركة']) {
 initial = name; const image = { style: {}, parentElement: parent };
 new domContext.exports.Harness().onImgError({ target: image });
 check(child.tag === 'span' && child.textContent === (name || '?').charAt(0) && image.style.display === 'none', 'safe initial fallback preserves DOM structure and behavior');
}
new domContext.exports.Harness().onImgError({ target: { style: {}, parentElement: null } });

// Execute unchanged resume directive with HttpClient routed through the actual interceptor.
const HttpClient = {}, NotificationService = {}; let captured;
const mockHttp = { get: (url, options) => { captured = { url, options, forwarded: sent(url) }; return { subscribe: () => {} }; } };
const noopDecorator = () => () => {};
const directiveContext = { exports: {}, URL, document, setTimeout,
 require: id => id.includes('@angular/core') ? { Directive: noopDecorator, Input: noopDecorator, HostBinding: noopDecorator, HostListener: noopDecorator, inject: token => token === HttpClient ? mockHttp : {} }
 : id.includes('@angular/common/http') ? { HttpClient } : id.includes('environment') ? { environment } : { NotificationService } };
vm.runInNewContext(compile(source('src/app/directives/secure-resume.directive.ts')), directiveContext);
for (const [property, resource] of [['resumeUserId','profile'], ['resumeOrderId','application']]) {
 const directive = new directiveContext.exports.SecureResumeDirective(); directive[property] = 42;
 directive.download({ preventDefault() {}, stopPropagation() {} });
 check(captured.url === `/api/resumes/${resource}/42` && captured.options.responseType === 'blob' && Boolean(captured.forwarded.headers.Authorization), 'authenticated resume request remains a trusted blob download');
}
console.log(`PASS: ${checks} focused frontend security checks; no credentials printed.`);
