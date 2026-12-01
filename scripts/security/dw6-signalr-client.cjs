const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = process.env.DW6_REPO || path.resolve(__dirname, '../..');
const ts = require(path.join(root, 'node_modules/typescript'));
let configuredUrl, starts = 0, unreadLoads = 0;
let finishStart, logger;
const diagnostics = [];
const handlers = new Map();
const connection = {
  state: 'Disconnected',
  on(name, handler) { handlers.set(name, handler); },
  onreconnecting() {}, onreconnected() {}, onclose() {},
  start() { starts++; this.state = 'Connecting'; return new Promise(resolve => { finishStart = () => { this.state = 'Connected'; resolve(); }; }); },
  async stop() { this.state = 'Disconnected'; },
  async invoke() {},
};
class HubConnectionBuilder {
  withUrl(url, options) { assert.equal(typeof options.accessTokenFactory, 'function'); configuredUrl = url; return this; }
  configureLogging(value) { logger = value; return this; }
  withAutomaticReconnect() { return this; }
  build() { return connection; }
}
const signal = initial => {
  let value = initial;
  const read = () => value;
  read.set = next => { value = next; };
  return read;
};
const moduleFixture = { exports: {} };
const source = fs.readFileSync(path.join(root, 'src/app/services/notifications.hub.service.ts'), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true } }).outputText;
const expectedUrl = 'https://signalr-fixture.example.invalid/hubs/notifications';
vm.runInNewContext(code, {
  exports: moduleFixture.exports,
  require(name) {
    if (name === '@angular/core') return { Injectable: () => type => type, signal, computed: fn => fn, inject: () => ({ getToken: () => '' }) };
    if (name === '@microsoft/signalr') return { LogLevel: { Warning: 3, Error: 4, None: 6 }, HubConnectionBuilder, HubConnectionState: { Connected: 'Connected', Connecting: 'Connecting', Disconnected: 'Disconnected' }, HttpTransportType: { WebSockets: 1 } };
    if (name === 'src/environments/environment') return { environment: { apiBase: 'https://fixture.example.invalid/api' }, signalR: { hubUrl: expectedUrl } };
    return {};
  },
  console: { error(message) { diagnostics.push(message); }, warn(message) { diagnostics.push(message); } },
});
(async () => {
  const api = { unreadCount$: { value: 0, next(value) { this.value = value; } }, loadUnreadCount() { unreadLoads++; return { subscribe() {} }; } };
  const service = new moduleFixture.exports.NotificationsHubService({ run: fn => fn() }, api);
  const first = service.connect();
  await service.connect();
  assert.equal(configuredUrl, expectedUrl, 'uses the separately exported configured hub URL');
  assert.equal(typeof logger?.log, 'function', 'transport logger must be explicitly controlled');
  for (let level = 0; level <= 6; level++) logger.log(level, 'transport URL with sensitive query marker');
  assert.deepEqual(diagnostics, ['SignalR transport warning', 'SignalR transport error', 'SignalR transport error']);
  assert.equal(starts, 1, 'overlapping connect calls must not create a second session');
  finishStart(); await first;
  assert.equal(service.state(), 'connected'); assert.equal(unreadLoads, 1);
  const readChanged = handlers.get('notifications:readChanged');
  for (const invalid of [null, undefined, 'invalid', { unread: 'invalid' }]) readChanged(invalid);
  assert.equal(api.unreadCount$.value, 0, 'malformed event payloads cannot change unread state');
  readChanged({ unread: 4 }); assert.equal(api.unreadCount$.value, 4);
  handlers.get('OrderHired')({}); assert.equal(api.unreadCount$.value, 5);
  service.disconnect(); assert.equal(service.state(), 'disconnected');
  console.log('PASS: SignalR client URL, concurrent connection guard, typed events and disconnect behavior (mock transport only).');
})().catch(() => { console.error('FAIL: SignalR client correctness regression. No credentials logged.'); process.exitCode = 1; });
