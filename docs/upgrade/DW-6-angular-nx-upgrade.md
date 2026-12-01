# DW-6.10 notification lifecycle/API checkpoint — 2026-12-01

Confirmed frontend defects: both NotificationsComponent signal bridges were created in ngOnInit after await, company orders did the same, the user control panel created a bridge in ngOnInit without teardown, and user jobs created an effect in ngOnInit without an injector. Bridges now initialize in Angular-owned fields, subscriptions attach before asynchronous connection completion, and component teardown disposes them. The existing user-job effect uses its component injector.

Read-only backend controller inspection confirms GET /api/notifications?onlyUnread=true returns an authenticated current-user list; there is no unread-count route and no separate company count endpoint. The frontend now derives a count from the actual list, propagates HTTP/malformed-response failures and never substitutes zero. The unsupported route was already present in original Dev; the earlier SignalR configuration correction exposed the dormant integration mismatch.

Relevant working-tree verification passed: TypeScript, strict templates, uncached development build, unchanged 66 security assertions and isolated notification lifecycle/API tests. Asset/logging fixes and permanent expanded regression helpers are being recorded in a separate checkpoint. This checkpoint is not a production-ready or live-backend sign-off.

The running backend's database cannot be confirmed as Dawwir_Test and User Secrets references platformJobs. The operator explicitly selected isolated testing only. No API request was sent to that backend, no real database was accessed and no backend file was modified. Existing DW-6 production/style/lint release gates remain unresolved.

---

# DW-6 — Angular 22 / Nx 24 final verification and release gates

Updated: 2026-12-01. Repository: `C:/Users/aisha/Desktop/Dawwir/dawwir-platform`; branch `DW-6-angular-nx-upgrade`.

## Outcome

The framework upgrade, modern esbuild/Vite builder migration, focused correctness fixes and product browser tests are implemented and checkpointed. **DW-6 is not fully closed or production-ready:** production still fails on 20 unchanged component-style limits, lint still fails on 507 architectural/naming recommendations, and real backend/SignalR end-to-end verification remains outstanding. Known npm advisories are zero; this does not mean the application is vulnerability-free.

## Reviewed local checkpoints

- `4f92826a92cc2e9bcb61aa2f4061097ad92542b6` — DW-6: Upgrade Angular 22 and Nx 24 with modern application builder
- `a2058a0488f04364c285d482c3efed057f380bc9` — DW-6.8: Fix lifecycle typing and Angular runtime correctness
- `4bae1f528c663a5cb4110c71bd8f2e192fd8bd1c` — DW-6.9: Replace generated Cypress coverage with Dawwir workflows

The first checkpoint combines tightly coupled previously uncommitted upgrade, compatibility and builder changes; a deliberately broken intermediate ngx-toastr runtime checkpoint was not created. The final documentation commit is identified by `git log -1 -- docs/upgrade/DW-6-angular-nx-upgrade.md` and supplied in the completion response. No existing commit was amended and no history was rewritten. No push or merge was performed.

## Versions and migration evidence

Angular framework/compiler: **22.2.7**; CLI/DevKit/schematics and approved build package: **22.2.8**; all Nx packages: **24.1.0**; TypeScript: **6.0.3**; Node: **24.16.0**, npm **11.13.0**. RxJS 7.8.2, Zone.js 0.16.3, SignalR 9.0.19, D3 7.9.2 and Cypress 16.4.0 are retained.

Completed upgrade stages were Nx 21.6.11 / Angular 20.3.9, Nx 22.7.12 / Angular 21.2.26, Nx 23.3.3 retaining Angular 21, then Nx 24.1.0 / Angular 22.2.7. Required official migrations were applied and stages verified before advancing. The completed 19-entry `migrations.json` is preserved; **no completed Angular/Nx upgrade migrations were restarted during stabilization**. Existing Eager change detection, standalone/Zone architecture, router/security contracts and `withXhr()` are retained.

References: [Angular compatibility](https://angular.dev/reference/versions), [Nx compatibility](https://nx.dev/docs/kb/angular-nx-version-matrix), [Nx update guidance](https://nx.dev/docs/guides/tips-n-tricks/advanced-update).

## Dependency allowlist

Compared final package names against `git show Dev:package.json`. The **only new direct name is approved devDependency `@angular/build@22.2.8`**. Removed original direct packages: `@nrwl/angular` (unused obsolete plugin/second Nx tree), `@angular/platform-browser-dynamic` (unused JIT bootstrap), and `@angular-devkit/build-angular` (no remaining Webpack target). Existing core/schematics packages remain for the Nx/Angular toolchain. Migration-added localize/platform-server/service-worker packages were removed because no supported target required them. No optional peers were promoted to direct dependencies and removed React/YAML or unrelated libraries were not reintroduced. No overrides, prereleases, forced/legacy-peer installs, global installs, npx downloads or node_modules patches were used.

`ngx-toastr` remains for existing CSS and erased configuration types only; its incompatible runtime is not imported. `@angular/animations` remains genuinely used by the profile prompt; it was not removed merely to hide deprecation notices.

| Direct package | Original Dev declaration | Final lockfile resolution |
| --- | --- | --- |
| `@angular-devkit/build-angular` | `20.1.6` | `removed` |
| `@angular-devkit/core` | `20.1.6` | `22.2.8` |
| `@angular-devkit/schematics` | `20.1.6` | `22.2.8` |
| `@angular/animations` | `^20.1.8` | `22.2.7` |
| `@angular/build` | `not present` | `22.2.8` |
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

## Modern builder

Reviewed and ran the installed official `@schematics/angular/migrations:use-application-builder` schematic against an in-memory Angular workspace adapted from the existing Nx project. Its output was inspected before applying the equivalent Nx changes; no temporary angular.json or migration scripts were committed. The official migration selected only the approved new build dependency and removed the old builder. The [official migration guidance](https://angular.dev/tools/cli/build-system-migration) describes the supported application builder and Vite-based development server.

- `build`, `serve`, `extract-i18n` use `@angular/build:application`, `:dev-server`, `:extract-i18n`. Existing `lint`, `serve-static` and e2e targets remain.
- `main` became `browser`; obsolete `buildOptimizer`, `vendorChunk`, `namedChunks` options were removed. Sass include path `.` preserves existing root-relative imports. Nx outputs/cache defaults were adapted.
- Output is `{ base: 'dist/platform-jobs-ui', browser: '' }`; no extra browser subdirectory. CSR only: no SSR, prerender, hydration, server worker or service-worker configuration was introduced.
- Assets/fonts/icons/public files and global styles remain configured unchanged. Development artifact inspection checks index/assets at the existing static-host root. **A successful production artifact was not produced**, so production deployment layout is not claimed verified.
- Budgets remain exactly 4kB/8kB component styles and 500kB/1MB initial bundle. Modern initial bundle: **970.46 kB**, a warning below the error limit. No budget was increased, disabled or bypassed.
- Final uncached Nx command durations were 16.1s for development and 17.1s for the failed production build. No controlled before/after benchmark is claimed: toolchain, source and cache/process conditions changed.

## Compatibility and correctness fixes

- Replaced only the incompatible ngx-toastr runtime with a project-owned Angular OnPush container behind existing NotificationService methods. Existing CSS, stack order/types, sanitized HTML, six positions, duplicate prevention, close/tap/keyboard interaction, progress/hover, 2s extended timeout and existing 3s/3.5s/4s defaults remain. Explicit owned-view rendering handles out-of-zone callers. DestroyRef clears timers, destroys/detaches the view and removes its host. Existing blocking SweetAlert dialogs remain distinct; its supported ESM distribution entry and official types avoid CommonJS warnings without allowlisting.
- Modernized global Sass color functions in 16 files through built-in color/math modules with legacy lightness clamping. Snapshot compilation proved byte-identical CSS (67 captured Sass warnings → 0); no visual redesign.
- Restored remember-me by registering its existing ngModel as standalone inside the reactive form. Token storage/interceptor policies are unchanged.
- Added 15 missing lifecycle interfaces, removed 7 unused imports/variables and 15 unused suppression comments, corrected inferred HTTP/chart/query types, replaced 17 unsafe explicit-any sites with inferred or checked unknown types, and removed 7 non-null assertions through guards/owned references.
- Company jobs now supplies an injection context to effect(), keeps existing company-scoped navigation, and validates nullable selection before member submission. Missing company response data takes the existing observable error path.
- SignalR reads the existing separately exported `signalR` configuration, uses an owned connection reference, prevents overlapping starts and checks unknown unread payloads. No new event, protocol, role or authorization permission was introduced. The Node regression mocks transport, so this is not a server authorization sign-off.
- Completeness UI checks unknown response/error envelopes, filters missing-field strings and uses an accurate partial DTO type instead of asserting fields it never receives. Percent-based eligibility behavior is unchanged. Removed undefined `fadeIn` and duplicate `slideUp` bindings. Floating/blocking prompts, refresh, skip and body-scroll restoration are covered by browser fixtures.
- The legacy prompt animation remains 180ms ease-out enter / 140ms ease-in leave. Native enter/leave equivalence for directly destroyed dynamic views, positioning transforms and modal behavior was not established; retain it until a focused visual/motion validation task rather than changing dismissal timing or centering incidentally. No animation dependency/provider was removed while it is used.
- TypeScript 6 bundler/preserve resolution, explicit src/libs paths, supported esModuleInterop and checked side-effect imports are retained. No any-based compiler workaround, diagnostic suppression, relaxed strictness, schema escape or broad OnPush/control-flow conversion was introduced.

## Lint analysis and follow-up ownership

**507 errors / 106 warnings → 507 errors / 45 warnings.** Existing `eslint ./src` scope, rules and severities remain unchanged. Applying current rules to original Dev source reproduced the 467 control-flow and 1 selector findings plus all original warning categories. The additional 39 OnPush findings come from explicit Eager metadata required to preserve pre-Angular-22 behavior; removing that metadata would change behavior. This comparison identifies source provenance under current rules, not a claim that the old ESLint version emitted identical diagnostics.

| Rule | Tool severity | Before | After | Remaining files | Follow-up |
| --- | --- | ---: | ---: | ---: | --- |
| `@angular-eslint/directive-selector` | error | 1 | 1 | 1 | DW-7 |
| `@angular-eslint/prefer-on-push-component-change-detection` | error | 39 | 39 | 39 | DW-8 |
| `@angular-eslint/template/prefer-control-flow` | error | 467 | 467 | 26 | DW-7 |
| `@angular-eslint/use-lifecycle-interface` | warning | 15 | 0 | 0 | Resolved |
| `@typescript-eslint/no-explicit-any` | warning | 59 | 42 | 7 | DW-7 API/DTO correctness follow-up |
| `@typescript-eslint/no-non-null-assertion` | warning | 10 | 3 | 2 | DW-7 API/DTO correctness follow-up |
| `@typescript-eslint/no-unused-vars` | warning | 7 | 0 | 0 | Resolved |
| `unused suppression comment` | warning | 15 | 0 | 0 | Resolved |

The errors are recommendations/contracts, not 507 confirmed runtime vulnerabilities. Control-flow/UI accessibility restructuring and any compatible secureResume selector migration belong to DW-7; change-detection/performance refactoring belongs to DW-8 and requires profiling. Remaining any/assertion sites span response-shape compatibility adapters, job/application data, reviews and edit-job skill lookup; reconcile these with verified API contracts and targeted failure fixtures in DW-7. Do not mechanically replace them with casts or weaken rules. The three remaining assertions include two review response accesses and a skill-map lookup; missing/malformed response behavior still deserves focused validation.

Remaining findings by affected file (line details are available through the reproducible JSON lint command):

- `@angular-eslint/directive-selector`: `src/app/directives/secure-resume.directive.ts`
- `@angular-eslint/prefer-on-push-component-change-detection`: `src/app/app.component.ts`, `src/app/pages/admin-dashboard/admin-dashboard.component.ts`, `src/app/pages/admin-dashboard/control-panel/admin-control-panel.component.ts`, `src/app/pages/admin-dashboard/control-panel/admin-micro-charts.component.ts`, `src/app/pages/admin-dashboard/control-panel/list-companies/company-detail/admin-company-detail-page.component.ts`, `src/app/pages/admin-dashboard/control-panel/list-companies/list-companies.component.ts`, `src/app/pages/admin-dashboard/control-panel/list-users/list-users.component.ts`, `src/app/pages/admin-dashboard/control-panel/settings/admin-settings.component.ts`, `src/app/pages/company-home/company-dashboard/add-member/company-add-member.component.ts`, `src/app/pages/company-home/company-dashboard/company-dashdoard.component.ts`, `src/app/pages/company-home/company-dashboard/company-profile/company-profile.component.ts`, `src/app/pages/company-home/company-dashboard/control-panel/company-control-panel.component.ts`, `src/app/pages/company-home/company-dashboard/jobs-list/add-job/company-add-job.component.ts`, `src/app/pages/company-home/company-dashboard/jobs-list/company-jobs-list.component.ts`, `src/app/pages/company-home/company-dashboard/jobs-list/edit-job/company-edit-job.component.ts`, `src/app/pages/company-home/company-dashboard/jobs-list/job-details/company-job-details.component.ts`, `src/app/pages/company-home/company-dashboard/orders/company-orders.component.ts`, `src/app/pages/company-home/company-dashboard/settings/company-settings.component.ts`, `src/app/pages/company-home/company-dashboard/team-list/company-team-list.component.ts`, `src/app/pages/company-home/company-home.component.ts`, `src/app/pages/company-home/company-jobs/company-jobs.component.ts`, `src/app/pages/complete-profile-prompt/complete-profile-prompt.component.ts`, `src/app/pages/home/about-platform/about-platform.component.ts`, `src/app/pages/home/contact-us/contact-us.component.ts`, `src/app/pages/home/home-hero/home-hero.component.ts`, `src/app/pages/home/home-page.component.ts`, `src/app/pages/home/latest-jobs/latest-jobs.component.ts`, `src/app/pages/home/search-job/search-job.component.ts`, `src/app/pages/notifications/notifications.component.ts`, `src/app/pages/user-home/user-dashboard/companies/company-detail/user-company-detail.component.ts`, `src/app/pages/user-home/user-dashboard/companies/list-copmany.component.ts`, `src/app/pages/user-home/user-dashboard/control-panel/user-control-panel.component.ts`, `src/app/pages/user-home/user-dashboard/jobs-saved/user-saved-jobs.component.ts`, `src/app/pages/user-home/user-dashboard/jobs/job-detail/user-job-detail.component.ts`, `src/app/pages/user-home/user-dashboard/jobs/user-jobs.component.ts`, `src/app/pages/user-home/user-dashboard/settings/user-settings.component.ts`, `src/app/pages/user-home/user-dashboard/user-dashboard.component.ts`, `src/app/pages/user-home/user-dashboard/user-profile/user-profile.component.ts`, `src/app/pages/user-home/user-home.component.ts`
- `@angular-eslint/template/prefer-control-flow`: `src/app/pages/admin-dashboard/control-panel/admin-control-panel.component.html`, `src/app/pages/admin-dashboard/control-panel/admin-micro-charts.component.ts`, `src/app/pages/admin-dashboard/control-panel/list-companies/company-detail/admin-company-detail-page.component.html`, `src/app/pages/admin-dashboard/control-panel/list-companies/list-companies.component.html`, `src/app/pages/admin-dashboard/control-panel/list-users/list-users.component.html`, `src/app/pages/admin-dashboard/control-panel/top-companies-widget.component.ts`, `src/app/pages/company-home/company-dashboard/add-member/company-add-member.component.html`, `src/app/pages/company-home/company-dashboard/company-profile/company-profile.component.html`, `src/app/pages/company-home/company-dashboard/control-panel/company-control-panel.component.html`, `src/app/pages/company-home/company-dashboard/jobs-list/add-job/company-add-job.component.html`, `src/app/pages/company-home/company-dashboard/jobs-list/company-jobs-list.component.html`, `src/app/pages/company-home/company-dashboard/jobs-list/edit-job/company-edit-job.component.html`, `src/app/pages/company-home/company-dashboard/jobs-list/job-details/company-job-details.component.html`, `src/app/pages/company-home/company-dashboard/orders/company-orders.component.html`, `src/app/pages/company-home/company-dashboard/team-list/company-team-list.component.html`, `src/app/pages/company-home/company-jobs/company-jobs.component.html`, `src/app/pages/complete-profile-prompt/complete-profile-prompt.component.html`, `src/app/pages/home/latest-jobs/latest-jobs.component.html`, `src/app/pages/notifications/notifications.component.html`, `src/app/pages/user-home/user-dashboard/companies/company-detail/user-company-detail.component.html`, `src/app/pages/user-home/user-dashboard/control-panel/user-control-panel.component.html`, `src/app/pages/user-home/user-dashboard/jobs-saved/user-saved-jobs.component.html`, `src/app/pages/user-home/user-dashboard/jobs/job-detail/user-job-detail.component.html`, `src/app/pages/user-home/user-dashboard/jobs/user-jobs.component.html`, `src/app/pages/user-home/user-dashboard/settings/user-settings.component.html`, `src/app/pages/user-home/user-dashboard/user-profile/user-profile.component.html`
- `@typescript-eslint/no-explicit-any`: `src/app/pages/company-home/company-dashboard/jobs-list/edit-job/company-edit-job.component.ts`, `src/app/pages/company-home/company-dashboard/jobs-list/job-details/company-job-details.component.ts`, `src/app/pages/company-home/company-dashboard/orders/company-orders.component.ts`, `src/app/pages/company-home/company-dashboard/team-list/company-team-list.component.ts`, `src/app/pages/user-home/user-dashboard/companies/company-detail/user-company-detail.component.ts`, `src/app/pages/user-home/user-dashboard/jobs/job-detail/user-job-detail.component.ts`, `src/app/services/orders.service.ts`
- `@typescript-eslint/no-non-null-assertion`: `src/app/pages/company-home/company-dashboard/jobs-list/edit-job/company-edit-job.component.ts`, `src/app/pages/user-home/user-dashboard/companies/company-detail/user-company-detail.component.ts`

## Template nullability review

**37 → 27 warnings.** Removed 10 redundant chains only where values are guaranteed: latest-jobs arrays are initialized and normalized with `?? []`; the phone FormControl is created synchronously; prompt missing fields are always initialized/normalized arrays. Remaining row/response guards are retained because current declared nonnullable DTOs are stronger than independently verified runtime contracts. No mass optional-chain deletion or warning suppression was used. This is an explicit unresolved contract question, not verified proof that all fields are nullable.

| Remaining location | Diagnostic | Expression | Decision |
| --- | --- | --- | --- |
| `src/app/pages/admin-dashboard/control-panel/top-companies-widget.component.ts:35` | NG8107 | `<ng-container *ngIf="c.owners?.length; else noOwner">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/admin-dashboard/control-panel/list-companies/company-detail/admin-company-detail-page.component.html:30` | NG8107 | `<span *ngIf="!d.logoUrl">{{ d.companyName?.charAt(0) }}</span>` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/admin-dashboard/control-panel/list-companies/company-detail/admin-company-detail-page.component.html:97` | NG8107 | `<div class="tableWrap" *ngIf="d.members?.length; else noMembers">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/companies/company-detail/user-company-detail.component.html:322` | NG8107 | `<div class="char-counter" [class.maxed]="(myComment?.length &#124;&#124; 0) >= 500">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/companies/company-detail/user-company-detail.component.html:323` | NG8107 | `{{ (myComment?.length &#124;&#124; 0) }} / 500` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/jobs/job-detail/user-job-detail.component.html:145` | NG8107 | `<section class="section" *ngIf="(j.categories?.length &#124;&#124; 0) > 0">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/jobs/job-detail/user-job-detail.component.html:153` | NG8107 | `<section class="section" *ngIf="(j.skills?.length &#124;&#124; 0) > 0">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/user-profile/user-profile.component.html:76` | NG8107 | `<section class="pillSection" *ngIf="p.languages?.length">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/user-profile/user-profile.component.html:79` | NG8107 | `<summary class="pillFold__btn" *ngIf="(p.languages?.length &#124;&#124; 0) > 12">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/user-profile/user-profile.component.html:89` | NG8107 | `<section class="pillSection" *ngIf="p.skills?.length">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/user-profile/user-profile.component.html:92` | NG8107 | `<summary class="pillFold__btn" *ngIf="(p.skills?.length &#124;&#124; 0) > 12">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/user-profile/user-profile.component.html:249` | NG8107 | `<button class="btn" type="button" (click)="addLanguage()" [disabled]="!langInput?.trim()">إضافة</button>` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/control-panel/user-control-panel.component.html:166` | NG8107 | `<div *ngIf="j.categories?.length"><div class="label">التصنيفات</div><div class="value">{{ j.categories.join('، ') }}</div></div>` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/control-panel/user-control-panel.component.html:167` | NG8107 | `<div *ngIf="j.skills?.length"><div class="label">المهارات</div><div class="value">{{ j.skills.join('، ') }}</div></div>` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/jobs-saved/user-saved-jobs.component.html:136` | NG8107 | `<div *ngIf="j.categories?.length"><div class="label">التصنيفات</div><div class="value">{{ j.categories.join('، ') }}</div></div>` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/user-home/user-dashboard/jobs-saved/user-saved-jobs.component.html:137` | NG8107 | `<div *ngIf="j.skills?.length"><div class="label">المهارات</div><div class="value">{{ j.skills.join('، ') }}</div></div>` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/control-panel/company-control-panel.component.html:291` | NG8107 | `<section class="drawer__section" *ngIf="u.skills?.length">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/control-panel/company-control-panel.component.html:298` | NG8107 | `<section class="drawer__section" *ngIf="u.languages?.length">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/team-list/company-team-list.component.html:242` | NG8107 | `<section class="drawer__section" *ngIf="u.skills?.length">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/team-list/company-team-list.component.html:249` | NG8107 | `<section class="drawer__section" *ngIf="u.languages?.length">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/jobs-list/company-jobs-list.component.html:142` | NG8102 | `<td class="center">{{ j.ordersCount ?? '—' }}</td>` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/jobs-list/job-details/company-job-details.component.html:186` | NG8107 | `<section class="card" *ngIf="(j.categories?.length &#124;&#124; 0) > 0">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/jobs-list/job-details/company-job-details.component.html:193` | NG8107 | `<section class="card" *ngIf="(j.skills?.length &#124;&#124; 0) > 0">` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/orders/company-orders.component.html:229` | NG8102 | `{{ profile.fullName?.charAt(0) ?? '؟' }}` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/orders/company-orders.component.html:229` | NG8107 | `{{ profile.fullName?.charAt(0) ?? '؟' }}` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/company-profile/company-profile.component.html:59` | NG8102 | `<b>{{ c.jobsCount ?? 0 }}</b>` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |
| `src/app/pages/company-home/company-dashboard/company-profile/company-profile.component.html:63` | NG8102 | `<b>{{ c.teamCount ?? 0 }}</b>` | Retain defensive API-row/response fallback; reconcile declared DTO nullability with verified response contract in DW-7. |

## Production style release blockers (DW-7)

Before/after below compares Angular 22 Webpack with Angular 22 application-builder runs, using the same limits. The original pre-upgrade baseline also failed 20 component budgets; exact original Angular-20 sizes are not invented here. No component styles were changed in the builder/quality phase.

| Component stylesheet | Before modern builder | Final modern builder |
| --- | ---: | ---: |
| `libs/features/auth/register/company-register/company-register-form.component.scss` | 9.51 kB | 9.46 kB |
| `src/app/pages/admin-dashboard/control-panel/admin-control-panel.component.scss` | 19.82 kB | 19.46 kB |
| `src/app/pages/admin-dashboard/control-panel/list-companies/company-detail/admin-company-detail-page.component.scss` | 11.61 kB | 11.61 kB |
| `src/app/pages/admin-dashboard/control-panel/list-companies/list-companies.component.scss` | 8.99 kB | 8.99 kB |
| `src/app/pages/admin-dashboard/control-panel/list-users/list-users.component.scss` | 8.87 kB | 8.87 kB |
| `src/app/pages/company-home/company-dashboard/company-profile/company-profile.component.scss` | 10.89 kB | 10.89 kB |
| `src/app/pages/company-home/company-dashboard/control-panel/company-control-panel.component.scss` | 19.82 kB | 19.46 kB |
| `src/app/pages/company-home/company-dashboard/jobs-list/company-jobs-list.component.scss` | 8.77 kB | 8.77 kB |
| `src/app/pages/company-home/company-dashboard/jobs-list/edit-job/company-edit-job.component.scss` | 9.57 kB | 9.57 kB |
| `src/app/pages/company-home/company-dashboard/orders/company-orders.component.scss` | 17.87 kB | 17.87 kB |
| `src/app/pages/company-home/company-dashboard/team-list/company-team-list.component.scss` | 16.34 kB | 15.99 kB |
| `src/app/pages/company-home/company-home.component.scss` | 10.47 kB | 10.47 kB |
| `src/app/pages/user-home/user-dashboard/companies/company-detail/user-company-detail.component.scss` | 17.82 kB | 17.82 kB |
| `src/app/pages/user-home/user-dashboard/companies/list-copmany.component.scss` | 9.21 kB | 9.21 kB |
| `src/app/pages/user-home/user-dashboard/control-panel/user-control-panel.component.scss` | 13.35 kB | 13.35 kB |
| `src/app/pages/user-home/user-dashboard/jobs-saved/user-saved-jobs.component.scss` | 11.24 kB | 11.24 kB |
| `src/app/pages/user-home/user-dashboard/jobs/job-detail/user-job-detail.component.scss` | 11.03 kB | 11.03 kB |
| `src/app/pages/user-home/user-dashboard/jobs/user-jobs.component.scss` | 11.17 kB | 11.17 kB |
| `src/app/pages/user-home/user-dashboard/user-profile/user-profile.component.scss` | 18.35 kB | 18.35 kB |
| `src/app/pages/user-home/user-home.component.scss` | 16.47 kB | 16.47 kB |

Inspected emitted CSS for repeated identical rules in all 35 warning/error stylesheets. Most have none; variables imports contain declarations only and do not repeatedly emit a global stylesheet/mixin payload. User-home has only 370 expanded duplicate bytes, far below its required reduction; isolated duplicates in saved-jobs/about-platform are similarly insufficient. Admin/company control panels emit identical large styles in separate encapsulated components; a shared Sass file alone would still emit the same per-component CSS and would not solve the budget. No unsafe rule deletion or global-style relocation was applied.

DW-7 proposals: review shared card/table/filter/toolbar markup and truly shared component boundaries for the control panels/orders/team/profile views; remove obsolete rules only after template/dynamic-class and computed-style coverage; consolidate selector/declaration duplication and responsive variants within each component where equivalent. Validate desktop/mobile RTL, breakpoints, state/hover/focus and computed styles before changing CSS. The affected component list above is the release-blocker backlog; do not spend this phase redesigning all of them or bypassing encapsulation budgets.

## Final verification

| Check | Actual result |
| --- | --- |
| Clean npm ci --strict-peer-deps | PASS |
| Complete dependency tree | PASS |
| Nx report | PASS |
| Application TypeScript | PASS |
| Strict Angular templates | PASS |
| Cypress TypeScript | PASS |
| Original Nx lint target (eslint ./src) | FAIL |
| Notification service/container lint | PASS |
| Uncached development build | PASS |
| Uncached production build | FAIL |
| 66 unchanged DW-5 checks | PASS |
| Mock SignalR client correctness test | PASS |
| Full npm audit | PASS |
| Production npm audit | PASS |
| Git diff whitespace checks | PASS |
| Original nine browser compatibility tests | PASS, unchanged assertions |
| Replaced homepage Cypress coverage | PASS, 3 tests |
| Additional correctness browser coverage | PASS, 2 tests |
| Direct dependency allowlist | PASS, only approved @angular/build added |
| Development static artifact layout | PASS, index/fonts/icons at existing output root |
| Production deployment artifacts | NOT VERIFIED: production build fails |

Clean install/tree/report/build checks were performed in the original repository after the user stopped their unrelated port-4200 server. That server initially locked Sass, causing EBUSY during npm ci/local repair; it was not stopped by the agent. A clean isolated HEAD archive also passed npm ci/tree checks while waiting, then its remaining checks were stopped to avoid repeating complete suites. Original-repository clean npm ci succeeded with an unchanged lockfile. No package source was manually patched. Supported Nx cache/native/workspace-data directories were isolated under ignored tmp; all build commands used --skip-nx-cache.

The final combined Cypress run passed 14/14 (9 unchanged compatibility, 2 correctness, 3 public homepage), using the clean-install repository and the Vite server. Both npm audits report zero known advisories. The original baseline had 112 full-tree findings (3 low,32 moderate,70 high,7 critical) and nine high production findings. Existing supported package upgrades removed vulnerable Angular/ws trees; ESLint 10.16.0's supported minimatch resolution removed [GHSA-g3hv-75wg-m249](https://github.com/isaacs/minimatch/security/advisories/GHSA-g3hv-75wg-m249). No audit exceptions or unsupported overrides were used.

All nine existing browser compatibility assertions and all 66 permanent security assertions were preserved; the security script only had an extra trailing blank line removed before first tracking it. Additional tests cover the actual Arabic heading, loaded assets, anonymous navigation, public job listing/search/reset, correct effect context and prompt lifecycle. Removed the generated login helper which only printed its arguments. Test traffic is intercepted or mocked using synthetic fixture identities; no real credentials, emails, backend or database operations. Headless installed Cypress/Electron was used; Electron deprecation remains a tooling warning, not a new browser installation. The transitive whatwg-encoding install deprecation and used Angular animation engine deprecation remain; no new direct replacement package was added. Nx also sets FORCE_COLOR while the terminal provides NO_COLOR, producing a Node color-environment notice; no warning suppression was configured.

## Commands and resumption

Use Node 24.16.0 with existing local executables. Stop only your own development server before npm ci if Windows locks dependencies. Do not rerun completed migrations.

```powershell
npm ci --strict-peer-deps
npm ls --all
node node_modules/nx/dist/bin/nx.js report
node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit
node node_modules/@angular/compiler-cli/bundles/src/bin/ngc.js -p tsconfig.app.json --noEmit
node node_modules/typescript/bin/tsc -p e2e/tsconfig.json --noEmit
node node_modules/nx/dist/bin/nx.js lint platform-jobs-ui --skip-nx-cache
node node_modules/eslint/bin/eslint.js ./src -f json
node node_modules/nx/dist/bin/nx.js build platform-jobs-ui --configuration=development --skip-nx-cache
node node_modules/nx/dist/bin/nx.js build platform-jobs-ui --configuration=production --skip-nx-cache
npm run test:security
node scripts/security/dw6-signalr-client.cjs
# Start the existing Vite-backed Angular server on isolated port 4306, then:
node node_modules/cypress/bin/cypress run --config-file e2e/cypress.dw6.config.cjs --browser electron
npm audit
npm audit --omit=dev
git diff --check
```

Resume with the DW-7 style/contract backlog and DW-8 performance recommendations above. Production artifacts/deployment validation cannot be signed off until an unchanged-budget build succeeds. There is no configured application unit-test target; a nonexistent nx test target is not reported as passing. Existing configured browser specs were executed through isolated Cypress configuration instead of colliding with user port 4200.

## Outstanding live/manual checklist

- In an approved isolated deployment, verify real applicant/Owner/admin login, authorized reads/writes, application/hiring and member workflows with server-enforced permissions and revoked sessions.
- Verify actual resume upload validation and owner/relevant-company authorized blob downloads, denied cross-user access and server responses.
- Verify SignalR negotiate/connect, legitimate personal/company delivery, forbidden subscriptions, token expiry, password/session/account/membership revocation on existing connections. Mocked transport does not prove these.
- Compare desktop/mobile Arabic RTL pages, fonts/icons, toast/modal motion and accessibility before any DW-7 styling/native-animation work. Review prompt positioning/leave cleanup under dynamic view destruction.
- Validate final production static assets and host SPA fallback once production builds pass; review deployment environment API/CORS/proxy settings separately without changing policies in this task.

No backend/database files were changed, no real database was accessed, no new product feature or auth/authorization policy was introduced, and no unauthorized dependency was added. No push, merge, reset, rebase or history rewrite occurred.

## DW-6.10 — Live Regression Fixes and Verification

Date: 2026-12-01

### Completed fixes

- Resolved Angular NG0203 injection-context errors.
- Corrected notification unread-count integration with the existing backend API.
- Corrected frontend-owned fallback asset paths.
- Prevented repeated failed-image fallback assignments.
- Removed sensitive SignalR, router and API payload logging.
- Added focused automated regression coverage.

### Verification results

- Frontend security regression checks: PASS (66/66).
- Cypress browser regression tests: PASS (18/18), using isolated mocked fixtures.
- SignalR client regression script: PASS (mock transport).
- DW-6.10 regression script: PASS.
- TypeScript and Angular template compilation: PASS.
- Development build: PASS.
- Full and production npm audits: zero known vulnerabilities reported.
- Git diff checks: PASS.

### Manual live-backend verification

All seven reported manual checks passed:

- Company dashboard initialization without NG0203.
- No unexpected unread-count API 404.
- Correct default user icon.
- Correct default company icon.
- No JWT printed in application console logs.
- Notifications and unread counts functioning.
- SignalR connection and dashboard navigation functioning.

Manual results were confirmed by the project developer. These focused checks do not replace comprehensive backend authorization, SignalR reconnection and revocation testing.

### DW-6.10 commits

- f2d6d3f — Notification lifecycle and API integration regressions.
- 034617e — Fallback asset paths and sensitive logging.
- 6fa50fe — Notification and asset regression tests.

### Outstanding technical debt and release gates

Based on the last recorded production and lint verification:

- 20 component-style budget violations.
- 507 ESLint errors.
- 45 ESLint warnings.
- 27 Angular template warnings.

Production build and lint remain unresolved. These counts must be revalidated after subsequent changes.

UI-related SCSS and accessibility issues are proposed for DW-7. Performance-related issues are proposed for DW-8. Remaining correctness and security findings must be classified and resolved independently.

No build budgets, compiler checks or lint policies were weakened.

DW-6 framework modernization and focused runtime stabilization are complete. Production readiness remains pending until all mandatory release gates are satisfied.
