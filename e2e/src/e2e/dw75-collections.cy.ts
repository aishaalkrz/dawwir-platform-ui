export {};
interface Debug75 extends Window {
  ng: { getComponent(el: Element): unknown; applyChanges(c: unknown): void };
}
function consumer75<T extends object>(selector: string): Cypress.Chainable<T> {
  return cy
    .get(selector)
    .then(
      (el) =>
        (
          el[0].ownerDocument.defaultView! as unknown as Debug75
        ).ng.getComponent(el[0]) as T
    ) as Cypress.Chainable<T>;
}
function session75(w: Window) {
  w.sessionStorage.setItem(
    'authToken',
    `${btoa('{}')}.${btoa(
      JSON.stringify({
        sub: '987654',
        exp: Math.floor(Date.now() / 1000) + 600,
      })
    )}.fixture`
  );
  w.sessionStorage.setItem(
    'roles',
    JSON.stringify([
      { roleName: 'User', roleScope: 'System' },
      { roleName: 'Admin', roleScope: 'System' },
      { roleName: 'Owner', roleScope: 'Company', companyId: 987654 },
    ])
  );
}
const user75 = {
  userId: 987655,
  fullName:
    'اسم تجريبي طويل للتحقق من قراءة النص العربي Synthetic long English content',
  email: 'synthetic-long-address@example.invalid',
  isActive: true,
  createdAt: '2026-12-01',
};
const company75 = {
  companyId: 987654,
  companyName: 'شركة تجريبية Synthetic company',
  industry: 'Software',
  sizeRange: '1-10',
  members: [{ ...user75, roleName: 'Owner' }],
  averageRating: 4,
  reviewsCount: 1,
  jobsCount: 1,
};
const job75 = {
  jobId: 987655,
  title: 'وظيفة تجريبية طويلة Synthetic job title',
  companyName: company75.companyName,
  jobType: 'Full Time',
  jobStatus: 'Open',
  locationCity: 'دمشق',
  postedAt: '2026-12-01',
  isSaved: true,
};
const order75 = {
  orderId: 987655,
  jobId: 987655,
  userId: 987655,
  applicantFullName: user75.fullName,
  jobTitle: job75.title,
  submittedAt: '2026-12-01',
  orderStatus: 'UnderReview',
};
const member75 = {
  ...user75,
  companyId: 987654,
  roleName: 'HR',
  roleId: 987656,
  joinedAt: '2026-12-01',
};
function fixtures75() {
  cy.intercept('https://localhost:7160/**', { statusCode: 503, body: {} });
  cy.intercept('**/api/**', { data: [], items: [], totalCount: 0 });
  cy.intercept('**/hubs/**', { statusCode: 503, body: {} });
  cy.intercept('GET', '**/api/notifications*', []);
  cy.intercept('GET', '**/api/profiles/me', {
    data: {
      userId: 987654,
      fullName: 'Synthetic profile',
      skills: [],
      languages: [],
    },
  });
  cy.intercept('POST', '**/api/admin/users/list', {
    items: [user75],
    totalCount: 200,
  });
  cy.intercept('POST', '**/api/admin/companies/list', {
    items: [company75],
    totalCount: 40,
  });
  cy.intercept('GET', '**/api/admin/companies/987654', company75);
  cy.intercept('GET', '**/api/admin/dashboard/summary', {});
  cy.intercept('GET', '**/api/admin/dashboard/top-companies*', [
    { ...company75, ownersCount: 1, employeesCount: 1, openJobsCount: 1 },
  ]);
  cy.intercept('GET', '**/api/companie/987654', { data: company75 });
  cy.intercept('GET', '**/api/companie/987654/team/paged*', {
    data: { items: [member75], totalCount: 200 },
  });
  cy.intercept('GET', '**/api/companie/987654/roles', {
    data: [{ id: 987656, name: 'HR', scope: 'Company' }],
  });
  cy.intercept('GET', '**/api/companies/987654/jobs*', {
    data: { items: [job75], totalCount: 40 },
  });
  cy.intercept('GET', '**/api/jobs/987655', { data: job75 });
  cy.intercept('GET', '**/api/users/me/saved-jobs', { data: [job75] });
  cy.intercept('GET', '**/api/users/me/saved-ids', { data: [987655] });
  cy.intercept(
    'GET',
    '**/api/orders/company/987654/summaries*',
    Array.from({ length: 25 }, (_, i) => ({ ...order75, orderId: 987655 + i }))
  );
  cy.intercept('GET', '**/api/orders/me/summaries', [order75]);
}
function bounds75(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  expect(r.width).greaterThan(0);
  expect(r.left).at.least(-1);
  expect(r.right).at.most(el.ownerDocument.defaultView!.innerWidth + 1);
}
describe('DW-7.5 tables, one-based pagination and dialogs (synthetic network only)', () => {
  beforeEach(fixtures75);
  for (const [name, route] of [
    ['admin users', '/admin/users', 'list-users.component.scss'],
    ['admin companies', '/admin/companies', 'list-companies.component.scss'],
    [
      'company jobs',
      '/company/987654/dashboard/jobs',
      'company-jobs-list.component.scss',
    ],
    [
      'company applications',
      '/company/987654/dashboard/orders',
      'company-orders.component.scss',
    ],
    [
      'company members',
      '/company/987654/dashboard/control-panel',
      'company-control-panel.component.scss',
    ],
    [
      'seeker applications',
      '/user/987654/dashboard/control-panel',
      'user-control-panel.component.scss',
    ],
    [
      'saved jobs',
      '/user/987654/dashboard/jobs-saved',
      'user-saved-jobs.component.scss',
    ],
    [
      'admin company members',
      '/admin/companies/987654',
      'admin-company-detail-page.component.scss',
    ],
    [
      'admin widget',
      '/admin/control-panel',
      'admin-control-panel.component.scss',
    ],
  ])
    it(`keeps ${name} native, readable and locally scrollable`, () => {
      cy.visit(route, { onBeforeLoad: session75 });
      cy.get('app-table tbody tr').should('have.length.at.least', 1);
      for (const width of [320, 768, 1366]) {
        cy.viewport(width, 900);
        for (const dir of ['rtl', 'ltr']) {
          cy.get('app-table').invoke('css', 'direction', dir);
          cy.get('app-table').should((el) => bounds75(el[0]));
          cy.get('.dw-data-table__scroll').should((el) => {
            bounds75(el[0]);
            expect(getComputedStyle(el[0]).overflowX).equal('auto');
          });
          cy.get('app-table table').should((el) => {
            expect(el[0].tagName).equal('TABLE');
            expect(getComputedStyle(el[0]).direction).equal(dir);
          });
          cy.get('app-table th')
            .first()
            .should((el) =>
              expect(getComputedStyle(el[0]).paddingInline).equal('20px')
            );
        }
      }
      cy.get('app-table').scrollIntoView();
      cy.screenshot('dw75-table-' + name, { capture: 'viewport' });
    });
  it('preserves admin pagination payloads, keyboard sorting, boundaries and bounded ellipses', () => {
    let requests = 0;
    cy.intercept('POST', '**/api/admin/users/list', (req) => {
      requests++;
      req.reply({ items: [user75], totalCount: 200 });
    }).as('users75');
    cy.visit('/admin/users', { onBeforeLoad: session75 });
    cy.wait('@users75');
    cy.get('app-pagination button[aria-label=السابق]').should('be.disabled');
    cy.get('app-pagination [aria-current=page]').should((el) =>
      expect(el.text().trim()).equal('1')
    );
    cy.get('app-pagination button').should('have.length.lessThan', 10);
    cy.get('.dw-pagination__ellipsis').should('be.visible');
    cy.get('app-pagination button[aria-label=التالي]').focus().type(' ');
    cy.wait('@users75')
      .its('request.body.pagination')
      .should('deep.equal', { pageNumber: 2, pageSize: 10 });
    cy.then(() => expect(requests).equal(2));
    cy.get('th .dw-table-sort').first().focus().type(' ');
    cy.wait('@users75')
      .its('request.body.sort.sortBy')
      .should('equal', 'FullName');
    cy.get('th[aria-sort=ascending],th[aria-sort=descending]').should(
      'have.length',
      1
    );
    cy.get('app-pagination [aria-current=page]').should((el) =>
      expect(el.text().trim()).equal('2')
    );
    cy.then(() => expect(requests).equal(3));
  });
  it('preserves client application pagination without duplicate network loads and keeps the status popover usable', () => {
    let gets = 0;
    cy.intercept('GET', '**/api/orders/company/987654/summaries*', (req) => {
      gets++;
      req.reply(
        Array.from({ length: 25 }, (_, i) => ({
          ...order75,
          orderId: 987655 + i,
        }))
      );
    }).as('orders75');
    cy.visit('/company/987654/dashboard/orders', { onBeforeLoad: session75 });
    cy.wait('@orders75');
    cy.get('app-pagination button[aria-label=التالي]').click();
    cy.get('app-pagination [aria-current=page]').should((el) =>
      expect(el.text().trim()).equal('2')
    );
    cy.then(() => expect(gets).equal(1));
    cy.get('td.status-cell .dropdown__trigger')
      .first()
      .then((el) =>
        el[0].scrollIntoView({
          behavior: 'instant',
          block: 'center',
          inline: 'center',
        })
      );
    cy.get('td.status-cell .dropdown__trigger')
      .first()
      .click({ scrollBehavior: false });
    cy.contains('.dropdown__option', 'تم الإرسال').should('be.disabled');
    cy.contains('.dropdown__option', 'مقابلة').click();
    cy.get('dialog[open]')
      .should('be.visible')
      .and('have.attr', 'aria-label', 'جدولة مقابلة');
    cy.get('dialog[open]').contains('button', 'إلغاء').click();
    cy.get('dialog[open]').should('not.exist');
  });
  it('preserves destructive confirmation/cancellation, default cancel focus and focus restoration', () => {
    let deletes = 0;
    cy.intercept('POST', '**/api/admin/users/hard-delete', (req) => {
      deletes++;
      req.reply({});
    }).as('delete75');
    cy.visit('/admin/users', { onBeforeLoad: session75 });
    cy.get('.actionBtn--danger').first().focus().click();
    cy.get('dialog[open]').should(
      'have.attr',
      'aria-label',
      'حذف المستخدم نهائياً'
    );
    cy.get('dialog[open] [data-dialog-cancel]').should('be.focused').type(' ');
    cy.get('dialog[open]').should('not.exist');
    cy.get('.actionBtn--danger').first().should('be.focused');
    cy.then(() => expect(deletes).equal(0));
    cy.get('.actionBtn--danger').first().click();
    cy.get('dialog[open]').contains('button', 'حذف نهائي').click();
    cy.wait('@delete75');
    cy.then(() => expect(deletes).equal(1));
  });
  it('keeps native dialog dropdowns above clipping, guards busy dismissal and preserves numeric role values', () => {
    cy.visit('/company/987654/dashboard/control-panel', {
      onBeforeLoad: session75,
    });
    consumer75<{
      editOpen: { set(v: boolean): void };
      editLoading: { set(v: boolean): void };
      roleOptions: { set(v: unknown[]): void };
      editRoleId(): number;
      editSaving: { set(v: boolean): void };
    }>('app-company-control-panel').then((c) => {
      c.roleOptions.set([{ id: 987656, name: 'HR', scope: 'Company' }]);
      c.editLoading.set(false);
      c.editOpen.set(true);
    });
    cy.get('dialog[open]')
      .should('be.visible')
      .find('.dropdown__trigger')
      .click();
    cy.get('.dropdown__menu:popover-open').should('be.visible');
    cy.get('.dropdown__option').first().click();
    consumer75<{ editRoleId(): number; editSaving: { set(v: boolean): void } }>(
      'app-company-control-panel'
    ).then((c) => {
      expect(c.editRoleId()).equal(987656);
      c.editSaving.set(true);
    });
    cy.get('dialog[open]').trigger('cancel');
    cy.get('dialog[open]').should('exist');
    consumer75<{ editSaving: { set(v: boolean): void } }>(
      'app-company-control-panel'
    ).then((c) => c.editSaving.set(false));
    cy.get('dialog[open]').trigger('cancel');
    cy.get('dialog[open]').should('not.exist');
  });
  it('preserves shared Promise confirmation results without automatic destructive actions', () => {
    cy.visit('/forget-password');
    let result: boolean | undefined;
    consumer75<{ notify: { confirm(message: string): Promise<boolean> } }>(
      'app-forgot-password'
    ).then((c) => {
      void c.notify.confirm('Synthetic confirmation').then((value) => {
        result = value;
      });
    });
    cy.get('.swal2-cancel').should('be.focused').type(' ');
    cy.then(() => expect(result).equal(false));
    consumer75<{ notify: { confirm(message: string): Promise<boolean> } }>(
      'app-forgot-password'
    ).then((c) => {
      void c.notify.confirm('Synthetic confirmation two').then((value) => {
        result = value;
      });
    });
    cy.get('.swal2-confirm').click();
    cy.then(() => expect(result).equal(true));
  });
  it('preserves toast interaction inside native dialogs and delivery after they close', () => {
    cy.visit('/company/987654/dashboard/control-panel', {
      onBeforeLoad: session75,
    });
    consumer75<{
      editOpen: { set(v: boolean): void };
      notify: { success(m: string, t: string, o: object): void };
    }>('app-company-control-panel').then((c) => {
      c.editOpen.set(true);
    });
    cy.get('dialog[open]').should('be.visible');
    consumer75<{ notify: { success(m: string, t: string, o: object): void } }>(
      'app-company-control-panel'
    ).then((c) =>
      c.notify.success('Synthetic dialog toast', '', {
        disableTimeOut: true,
        tapToDismiss: false,
      })
    );
    cy.get('dialog[open] .toast-close-button').should('be.visible').click();
    cy.get('.dw-toast').should('not.exist');
    cy.get('dialog[open]').contains('button', 'إلغاء').click();
    consumer75<{ notify: { success(m: string, t: string, o: object): void } }>(
      'app-company-control-panel'
    ).then((c) =>
      c.notify.success('Synthetic subsequent toast', '', {
        disableTimeOut: true,
      })
    );
    cy.get('body > app-notification-toasts .dw-toast').should('be.visible');
  });
  it('keeps account-dialog validation, keyboard focus trapping, scrolling and Escape cancellation', () => {
    cy.viewport(320, 640);
    cy.visit('/user/987654/dashboard/settings', { onBeforeLoad: session75 });
    cy.get('.tile--danger').click();
    cy.get('dialog[open]')
      .should('be.visible')
      .and('have.attr', 'aria-labelledby', 'dangerTitle')
      .should((el) => {
        bounds75(el[0]);
        expect(el[0].getBoundingClientRect().height).at.most(620);
      });
    cy.get('dialog[open]').contains('button', 'حذف نهائي').click();
    cy.get(
      'dialog[open] button.dangerBtn--danger,dialog[open] button.dw-button--danger'
    )
      .last()
      .should('be.disabled');
    cy.get('dialog[open] button').last().focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should((el) =>
      expect(el[0].closest('dialog[open]')).not.equal(null)
    );
    cy.screenshot('dw75-account-dialog-mobile', { capture: 'viewport' });
    cy.press(Cypress.Keyboard.Keys.ESC);
    cy.get('dialog[open]').should('not.exist');
    cy.document().should((d) => {
      expect(d.body.style.overflow).not.equal('hidden');
      expect(d.documentElement.style.overflow).not.equal('hidden');
    });
  });
  it('keeps native detail drawer direction, safe close and its existing content', () => {
    cy.visit('/user/987654/dashboard/jobs-saved', { onBeforeLoad: session75 });
    cy.get('td.col-title').first().click();
    cy.get('dialog[open]')
      .should('be.visible')
      .and('contain.text', job75.title);
    cy.get('dialog[open]').should((el) => {
      bounds75(el[0]);
      expect(getComputedStyle(el[0]).direction).equal('rtl');
    });
    cy.press(Cypress.Keyboard.Keys.ESC);
    cy.get('dialog[open]').should('not.exist');
  });
  it('keeps company job pagination one-based and sends exactly one request per page change', () => {
    let calls = 0;
    cy.intercept('GET', '**/api/companies/987654/jobs*', (req) => {
      calls++;
      req.reply({ data: { items: [job75], totalCount: 40 } });
    }).as('jobs75');
    cy.visit('/company/987654/dashboard/jobs', { onBeforeLoad: session75 });
    cy.wait('@jobs75');
    cy.get('app-pagination button[aria-label=التالي]').click();
    cy.wait('@jobs75').then((x) => {
      expect(new URL(x.request.url).searchParams.get('page')).equal('2');
    });
    cy.then(() => expect(calls).equal(2));
    cy.get('app-pagination [aria-current=page]').should((el) =>
      expect(el.text().trim()).equal('2')
    );
  });
});
