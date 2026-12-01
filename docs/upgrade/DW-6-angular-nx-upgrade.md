# DW-6.9 test checkpoint — 2026-12-01

Correctness checkpoint: `a2058a0` — `DW-6.8: Fix lifecycle typing and Angular runtime correctness`.

Replaced the unchanged generated Welcome assertion with three deterministic product tests: Arabic heading and actual public asset/job rendering, primary navigation/anonymous login access, and keyword search/reset to latest jobs. Focused run passed 3/3 on the Vite server. Retained the original nine compatibility tests unchanged; the isolated config also includes two correctness browser regressions. Removed the fake `cy.login` command which merely logged arguments. Added a Node/TypeScript-based mocked SignalR client regression using existing dependencies: separately exported URL, overlapping connection guard, malformed event handling, unread delivery and disconnect pass. This is client behavior evidence only, not live backend/SignalR authorization evidence.

All test API/hub traffic is intercepted or mocked. No real accounts, credentials, emails or database operations are involved. Final clean-install verification and consolidated report are next.

---

# DW-6.8 correctness checkpoint — 2026-12-01

Prior combined upgrade/compatibility/builder checkpoint: `4f92826` — `DW-6: Upgrade Angular 22 and Nx 24 with modern application builder`. It combines the tightly coupled original uncommitted migration work; no intermediate broken toast/runtime checkpoint was created.

Current focused verification: application and Cypress TypeScript pass, strict Angular template compilation passes (27 visible warnings, previously 37), 66 security assertions remain intact, and two additional deterministic browser tests pass for company-job filters and floating/blocking completeness prompts. All previous 9 compatibility tests and 3 replacement public homepage tests passed on Vite; the homepage replacement is saved separately in the next checkpoint.

Correctness fixes: effect injection context and scoped job navigation; SignalR uses the existing separately exported configuration and an owned connection reference instead of unchecked environment/hub assertions; duplicate connection-start attempts are avoided. Existing protocols and permissions are unchanged. Completeness handling uses unknown/checked envelopes and typed missing-field arrays; missing company response data now uses the existing observable error path. A missing selected role fails validation before submission. Removed undeclared `fadeIn` and duplicate `slideUp` bindings; the used 180ms/140ms legacy animation remains pending visual equivalence of native enter/leave during dynamically destroyed views. Notification implementation was reviewed: sanitized bindings, timer/view cleanup, duplicate handling, keyboard dismissal and explicit rendering remain unchanged.

Lint: **507 errors / 45 warnings**, down from 507 / 106. Fixed all 15 missing lifecycle interfaces, all 7 unused-variable/import findings and all 15 unused suppression comments, 17 explicit-any findings and 7 non-null assertions. Remaining errors: 467 control-flow recommendations (legacy source), 39 OnPush recommendations (required behavior-preserving Eager migration metadata), 1 pre-existing secure-resume selector naming conflict. Remaining warnings: 42 explicit-any and 3 non-null assertions requiring broader API/DTO review. Applying the current rules to original Dev source reproduced all original warning categories and the 468 non-OnPush errors; the extra 39 errors are the explicit Angular migration metadata conflicting with a new recommendation, not evidence of a behavior regression. No rule was weakened or suppressed.

Production remains failed on 20 original component-style budgets. Static CSS analysis found no repeated identical emitted rules in most affected files; the largest two control-panel stylesheets happen to match across separate encapsulated components, but a shared Sass import would still emit them twice. Removing small duplicates (370 expanded bytes in user-home) cannot reduce its 16.47kB compiled size below 8kB. No component CSS was moved globally or discarded. Detailed per-component sizes and DW-7 proposals follow in the final report.

Final clean install, all-target checks and audits will be recorded at the final documentation checkpoint; no production-readiness claim is made here.

---

# DW-6.7 checkpoint — 2026-12-01

The official Angular 22.2.8 application-builder schematic was evaluated in memory against an Nx-to-Angular workspace adapter, then its reviewed result was applied to the existing Nx targets. No upgrade migrations were rerun. The only new direct dependency is approved devDependency `@angular/build@22.2.8`; the unused direct `@angular-devkit/build-angular` was removed after checking all workspace targets. Build, serve and extract-i18n now use `@angular/build`; Nx cache metadata was adapted. Output uses `{base: 'dist/platform-jobs-ui', browser: ''}`, CSR only. Zone/withXhr/interceptor, versions and budgets are unchanged.

Verified checkpoint: strict dependency install/tree, application TypeScript, strict Angular templates, 66 unchanged security assertions and uncached development build pass. Uncached production still fails with the same 20 component-style budget errors. Modern initial output is 969.72 kB (warning, below 1 MB error); this is not production-ready. Prior lint: 507 errors / 106 warnings. Lint analysis, product-specific Cypress replacement, nullability review and final reproducible verification continue after this checkpoint. Prior 9 browser tests passed before this migration; Vite regression testing is pending here.

The earlier DW-6 report below is historical evidence, superseded where this checkpoint explicitly updates it. Commit hash will be recorded by the next documentation checkpoint.

---

# DW-6 — Angular / Nx upgrade and final stabilization

Date: 2026-11-30. Frontend branch: `DW-6-angular-nx-upgrade`.

## Release status

Angular 22.2.7 / Nx 24.1.0 is installed with a reproducible lockfile and zero reported npm advisories. Development compilation and focused browser/security checks pass. **This is not a release-ready production-build sign-off:** the unchanged component-style budgets still fail, the existing lint policies reject substantial legacy code, and the generated legacy Welcome test fails. No backend, database, real accounts, commits, pushes or merges were involved. No claim is made that the application is vulnerability-free.

## Compatibility and upgrade path

The [Angular compatibility table](https://angular.dev/reference/versions) permits Node ^24.15.0 and TypeScript >=6.0 <6.1 for Angular 22; the actual runtime is Node 24.16.0 / npm 11.13.0, with TypeScript 6.0.3 and RxJS 7.8.2. The [Nx matrix](https://nx.dev/docs/kb/angular-nx-version-matrix) supports Angular 22.2 with Nx 24. Angular framework/compiler packages are 22.2.7; CLI/DevKit/schematics are 22.2.8, and all direct Nx packages are 24.1.0. D3, Zone.js and SignalR were retained and validated by compilation/dependency checks; live SignalR delivery was not tested.

Completed stages (not rerun during final stabilization):

1. Nx 21.4.1 → 21.6.11, Angular 20.1 → 20.3.9 / TypeScript 5.9.3.
2. Nx 22.7.12, Angular 21.2.26 / CLI 21.2.31.
3. Nx 23.3.3, retaining Angular 21 and running the required Nx/Cypress migrations.
4. Nx 24.1.0, then Angular 22.2.7 / CLI 22.2.8 / TypeScript 6.0.3 through official migrations. The final 19-entry `migrations.json` is retained as completed migration evidence.

The local Nx CLI was used (`node node_modules/nx/bin/nx.js migrate nx@<stage> --interactive=false`, then installation and `migrate --run-migrations=migrations.json --create-commits=false`). Required/optional migration plans were reviewed to select the necessary Angular major migration. Angular core and CLI 22 migration plans were combined before execution. Each Angular major stage passed type/template compilation, development build, peer validation and the 66 security checks before proceeding. No optional standalone, control-flow, zoneless, SSR, PWA or application-builder conversion was performed. See [Nx upgrade guidance](https://nx.dev/docs/guides/tips-n-tricks/advanced-update).

## Direct dependency allowlist and removals

`git show Dev:package.json` was inspected before cleanup and compared to the final manifest. **New direct dependency names: none.** Removed original direct names: `@angular/platform-browser-dynamic`, `@nrwl/angular`. There are no overrides or forced/legacy-peer resolutions.

- `@nrwl/angular`: unused old plugin, no targets/imports referenced it; it pulled an obsolete second Nx tree and legacy `@nx/linter`. Existing targets use `@nx/*`. No standalone `@nx/linter` dependency was retained.
- `@angular/platform-browser-dynamic`: no application/JIT/bootstrap or configured test target used it; the application uses `bootstrapApplication` and AOT. Removed the unused deprecated package.
- Migration-added `@angular/localize`, `@angular/platform-server`, `@angular/service-worker` were removed: there are no localization, SSR or service-worker targets/imports requiring them. They were not in the original allowlist.
- React, ReactDOM, ReactRefresh, YAML and other optional peers were not promoted to direct dependencies. No new frameworks, CSS libraries or test tools were added.
- `@angular/animations` remains necessary for the existing complete-profile prompt. `provideAnimations()` remains; redundant `BrowserAnimationsModule` provisioning was removed. A native animation rewrite is deferred to preserve behavior. Zone change detection remains enabled.
- `ngx-toastr` remains only for existing toast CSS and erased configuration types. Its incompatible runtime JavaScript is no longer imported or provided.

Versions below are the original Dev manifest ranges versus final lockfile resolutions (not a claim that every original range was installed exactly):

| Direct package | Original Dev declaration | Final resolved version |
| --- | --- | --- |
| `@angular-devkit/build-angular` | `20.1.6` | `22.2.8` |
| `@angular-devkit/core` | `20.1.6` | `22.2.8` |
| `@angular-devkit/schematics` | `20.1.6` | `22.2.8` |
| `@angular/animations` | `^20.1.8` | `22.2.7` |
| `@angular/cli` | `~20.2.1` | `22.2.8` |
| `@angular/common` | `^20.1.8` | `22.2.7` |
| `@angular/compiler` | `^20.1.8` | `22.2.7` |
| `@angular/compiler-cli` | `20.1.8` | `22.2.7` |
| `@angular/core` | `^20.1.8` | `22.2.7` |
| `@angular/forms` | `^20.1.8` | `22.2.7` |
| `@angular/language-service` | `20.1.8` | `22.2.7` |
| `@angular/platform-browser` | `^20.1.8` | `22.2.7` |
| `@angular/platform-browser-dynamic` | `^20.1.8` | `removed` |
| `@angular/router` | `^20.1.8` | `22.2.7` |
| `@eslint/js` | `^9.8.0` | `10.0.1` |
| `@microsoft/signalr` | `^9.0.6` | `9.0.19` |
| `@nrwl/angular` | `^19.8.4` | `removed` |
| `@nx/angular` | `21.4.1` | `24.1.0` |
| `@nx/cypress` | `21.4.1` | `24.1.0` |
| `@nx/eslint` | `21.4.1` | `24.1.0` |
| `@nx/eslint-plugin` | `21.4.1` | `24.1.0` |
| `@nx/js` | `21.4.1` | `24.1.0` |
| `@nx/web` | `21.4.1` | `24.1.0` |
| `@nx/workspace` | `21.4.1` | `24.1.0` |
| `@schematics/angular` | `20.1.6` | `22.2.8` |
| `@swc-node/register` | `~1.9.1` | `1.12.1` |
| `@swc/core` | `~1.5.7` | `1.16.22` |
| `@swc/helpers` | `~0.5.11` | `0.5.24` |
| `@types/d3` | `^7.4.3` | `7.4.3` |
| `@types/node` | `18.16.9` | `24.19.4` |
| `@typescript-eslint/utils` | `^8.19.0` | `8.74.0` |
| `angular-eslint` | `20.0.0` | `22.8.0` |
| `cypress` | `^14.2.1` | `16.4.0` |
| `d3` | `^7.9.0` | `7.9.2` |
| `eslint` | `^9.8.0` | `10.16.0` |
| `eslint-config-prettier` | `^10.0.0` | `10.1.9` |
| `eslint-plugin-cypress` | `^3.5.0` | `7.2.0` |
| `ngx-toastr` | `^19.0.0` | `19.1.0` |
| `nx` | `21.4.1` | `24.1.0` |
| `prettier` | `^2.6.2` | `2.8.8` |
| `rxjs` | `~7.8.0` | `7.8.2` |
| `sweetalert2` | `^11.23.0` | `11.26.26` |
| `tslib` | `^2.3.0` | `2.9.1` |
| `typescript` | `5.8.3` | `6.0.3` |
| `typescript-eslint` | `^8.19.0` | `8.74.0` |
| `zone.js` | `~0.15.0` | `0.16.3` |

Additional original installed baseline: runtime Angular 20.1.8; CLI 20.2.2 / DevKit 20.1.6; Nx 21.4.1; TypeScript 5.8.3; SignalR 9.0.6 and ws 7.5.10; ngx-toastr 19.1.0; Zone.js 0.15.1; Cypress 14.5.4. Final transitive ws versions: 7.5.14, 8.18.2, 8.23.1.

## Root causes and focused fixes

### Toast compatibility and interactions

The development build failed because ngx-toastr 19.1.0 imports the removed Angular `ComponentFactoryResolver`. The original package's stable 20.0.5 release declares Angular 21 peers, so it was not forced into Angular 22; the [upstream repository](https://github.com/scttcper/ngx-toastr) is archived. No fork or new dependency was introduced.

The existing `NotificationService` now uses Angular `createComponent`, signals and a small project-owned OnPush toast container. Existing call sites, message types, HTML sanitization, top-center placement, stacked/newest-first behavior, duplicate prevention, close/tap dismissal, progress bars, hover pause, 2-second extended timeout, and wrapper default timeouts (success/info 3s, warning 3.5s, error 4s) are retained. Existing ngx-toastr CSS and its appearance are reused. Six existing position classes are supported. SweetAlert confirmation/alert dialogs remain separate; nonblocking toasts were not replaced by modals.

Owned view updates are explicit so notifications raised outside the Angular zone render reliably. The container's only CSS consists of uniquely named opacity/progress keyframes; global encapsulation prevents Angular from renaming keyframes referenced through dynamic style bindings. Toast messages remain Angular-sanitized, and keyboard dismissal is supported. This is a focused replacement for the wrapper's used behavior, not an implementation of the entire ngx-toastr API.

SweetAlert now uses the existing package's declared ESM distribution entry, with a declaration that reexports official package types. No CommonJS allowlist/suppression was added; the final build does not report a SweetAlert CommonJS warning.

### Sass, templates and TypeScript 6

- Replaced deprecated global `mix`, `darken`, `lighten` calls in 16 SCSS files with built-in `sass:color` / `sass:math`. Explicit lightness clamping preserves legacy edge behavior. A snapshot comparison compiled all 16 original/current stylesheets and confirmed byte-identical CSS; captured deprecation warnings fell from 67 to zero. No style redesign or warning suppression was used.
- Removed the 10 confirmed NG8113 unused standalone imports. Removed guaranteed-nonnullable optional access in the initialized jobs array and company phone control. Remaining 37 NG8107/NG8102 diagnostics concern existing model/API nullability assumptions and remain visible rather than weakening diagnostics or indiscriminately removing runtime guards.
- Retained required Angular migration compatibility changes (explicit Eager change detection on existing components, safe-navigation compatibility and `withXhr()` to preserve upload/download behavior). No mass OnPush conversion was attempted.
- Replaced deprecated `baseUrl` with explicit `src/*` and `libs/*` paths; aligned module resolution with bundler/preserve, enabled supported `esModuleInterop` and checked side-effect imports. Removed temporary deprecation and template-warning suppressions. Existing strict template, injection and TypeScript checks remain enabled.
- Cypress uses the inherited bundler resolution with `module: preserve`; the example command's global declaration is made a proper module with `export {}`.
- Browser checks reproduced a broken remember-me checkbox registration inside a reactive form. Marking its existing `ngModel` as standalone restores its actual value/storage selection; login contracts and token storage policy are unchanged.

### Security audit remediation

Baseline audit: 112 findings overall (3 low, 32 moderate, 70 high, 7 critical), including nine high production findings. Framework/toolchain and SignalR patch upgrades removed those vulnerable trees. The remaining ESLint/minimatch advisory [GHSA-g3hv-75wg-m249](https://github.com/isaacs/minimatch/security/advisories/GHSA-g3hv-75wg-m249) was resolved through the existing ESLint direct package upgrade to 10.16.0 and normal supported dependency resolution. No audit exceptions, unsupported overrides, `audit fix --force`, package source patches or new direct minimatch dependency were used. Final full and production audits both report zero known advisories.

## Final verification

| Check | Actual result |
| --- | --- |
| Clean `npm ci --strict-peer-deps` | PASS (exit 0) |
| Complete `npm ls --all --json` | PASS (exit 0) |
| Nx report | PASS (exit 0) |
| Application TypeScript | PASS (exit 0) |
| Angular templates (strict) | PASS (exit 0) |
| Cypress/config TypeScript | PASS (exit 0) |
| Original Nx lint target (`eslint ./src`) | FAIL (exit 1) |
| Changed notification service/container ESLint | PASS (exit 0) |
| Uncached development build | PASS (exit 0) |
| Uncached production build | FAIL (exit 1) |
| DW-5 security regression script | PASS (exit 0) |
| Full npm audit | PASS (exit 0) |
| Production npm audit | PASS (exit 0) |
| Git diff whitespace checks | PASS (exit 0) |
| Focused Cypress browser smoke | PASS: 9/9; headless Electron 150 / Cypress 16.4.0 |
| Existing generated Cypress spec | FAIL: 0/1; expects `/Welcome/` in the existing Arabic homepage heading |
| Sass output equivalence | PASS: 16/16 byte-identical compiled stylesheets |
| Direct dependency allowlist | PASS: no additional direct dependency names |

The clean install initially hit Windows EBUSY on the just-stopped isolated server's Sass directory. After its processes exited, a clean `npm ci --strict-peer-deps` succeeded; no unrelated user development server was stopped. The lockfile hash remained unchanged across the successful clean installation. Nx builds used `--skip-nx-cache`, disabled the daemon/cloud, and isolated `NX_CACHE_DIRECTORY`, `NX_WORKSPACE_DATA_DIRECTORY`, `NX_NATIVE_FILE_CACHE_DIRECTORY` to avoid Windows native cache collisions.

The permanent `npm run test:security` script retains all 66 DW-5 assertions for trusted exact-origin/API-path JWT attachment, public-auth exclusions, remember-me behavior, safe company fallback rendering and authorized resume XHR behavior. No DW-5 application security code was weakened.

Browser smoke used synthetic browser-only session fixtures and intercepted API/hub requests; it did not access backend/database accounts, send real mail or use production credentials. It verified four stacked toast types, duplicates, six positions, sanitized content, CSS placement/color/width, close/tap/hover/progress/default timeout interactions, recovery form validation, anonymous route guards, applicant/Owner/admin login routing and remember-me storage, plus authenticated resume upload and download through the real frontend service/directive. An unsigned fixture is solely a mocked browser test aid and was never sent to a real server. The legacy generated Welcome spec was executed unchanged with network isolation and its actual failing assertion was retained. There is no configured application unit-test target; `npm test`/`nx test` is not represented as a passing suite.

Commands for verification (using existing local tools, never automatic downloads):

```powershell
npm ci --strict-peer-deps
npm ls --all
node node_modules/nx/dist/bin/nx.js report
node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit
node node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js -p tsconfig.app.json --noEmit
node node_modules/typescript/bin/tsc -p e2e/tsconfig.json --noEmit
node node_modules/nx/dist/bin/nx.js lint platform-jobs-ui --skip-nx-cache
node node_modules/nx/dist/bin/nx.js build platform-jobs-ui --configuration=development --skip-nx-cache
node node_modules/nx/dist/bin/nx.js build platform-jobs-ui --configuration=production --skip-nx-cache
npm run test:security
# Start isolated frontend on 127.0.0.1:4306 before the focused browser suite:
node node_modules/cypress/bin/cypress run --config-file e2e/cypress.dw6.config.cjs --browser electron
npm audit
npm audit --omit=dev
git diff --check
```

## Unresolved checks and required decisions

1. **Production component budgets:** 20 component-style budget errors remain against the original 8kB limit (4kB warning). The baseline already failed this limit on 20 stylesheets; no budgets were raised/disabled. Initial bundle budgets (500kB warning / 1MB error), output path `dist/platform-jobs-ui`, assets, styles, environment and development targets were retained. A separate scoped SCSS reduction/shared-style task is needed; visual equivalence needs review. The Sass modernization deliberately preserved output instead of hiding this problem.
2. **Lint:** 613 problems (507 errors, 106 warnings). This includes recommended control-flow modernization, selectors/accessibility and legacy code rules; the new Angular ESLint rule also rejects the official migration's Eager components. Broad template/OnPush refactoring would change scope/behavior and was not performed. Original `eslint ./src` scope is preserved; changed notification code passes its own lint check. Do not treat lint as green.
3. **Existing generated e2e test:** the homepage is Arabic and has no Welcome heading; the legacy `cy.login` helper is only an example, not an authentication test. Replacing this obsolete generated spec with maintained product assertions requires a separately agreed test cleanup. The new focused suite does not mask the old failure.
4. **Deprecated builder — approval required:** the [official build-system migration](https://angular.dev/tools/cli/build-system-migration) supports moving the legacy browser builder to the stable application builder; esbuild/Vite can improve development/build performance and remove the deprecated Webpack tooling. Proposed separate change: use the reviewed official `use-application-builder` schematic, approve adding aligned `@angular/build` as a direct devDependency, change build/serve targets, translate `main`→`browser` and remove Webpack-only options, and preserve `outputPath` with its base/browser settings so artifacts remain in `dist/platform-jobs-ui`. Verify Nx targets, assets, SCSS resolution, deployment output layout, budgets, environment replacements, dev-server behavior and all regressions. Risks include builder option incompatibilities, output nesting and SCSS/asset resolution changes; no SSR addition is needed or authorized. **Neither that dependency nor the builder/architecture change was implemented.**
5. **Used animation deprecation:** existing prompt animations still require the deprecated engine; conversion to native enter/leave is deferred. Other transitive install notices (e.g. whatwg-encoding) are not known audit advisories; no new direct replacement dependency was added.
6. **Browser/production validation still required:** actual backend-authorized CRUD/application/company-member/admin workflows, live SignalR subscription/delivery/revocation, and full RTL visual comparison across desktop/mobile were not established by the mocked smoke suite. Run these in an approved isolated deployment after resolving production build blockers. Electron is deprecated as a Cypress browser; use installed Chrome/Edge for future CI coverage. No credentials/tokens are included here.

## Changed-file guide

- Dependency/migration tooling: `package.json`, `package-lock.json`, `migrations.json`, `nx.json`, `project.json`, `.gitignore`, `.prettierignore`, `tsconfig.json`, `tsconfig.app.json`, `e2e/tsconfig.json`, `e2e/eslint.config.mjs`.
- Notification compatibility: `libs/shared/ui/notification/notification.service.ts`, new `toast-container.component.ts`, `src/app/app.config.ts`, `src/main.ts`, new `src/types/sweetalert2-esm.d.ts`.
- Required Angular metadata/template migrations across existing components; targeted unused-import cleanup and 16 Sass files under `src/app/pages` / `libs` (review with `git diff --stat`). `libs/features/auth/login-form/login-form.component.html` restores remember-me binding.
- Verification: permanent `scripts/security/dw58-security.cjs`, new `e2e/cypress.dw6.config.cjs`, new `e2e/src/e2e/dw6-compatibility.cy.ts`, and module declaration fix in `e2e/src/support/commands.ts`. Reviewed generated AI migration instruction files were removed; scratch fixtures, cache/download/build outputs are ignored rather than retained as project tools.
- This report. Existing unrelated uncommitted work and DW-5 protections were preserved. No application source was patched under `node_modules` and no new dependencies were introduced outside the original allowlist.
