export {};
interface Debug74 extends Window {
  ng: {
    getComponent(element: Element): unknown;
    applyChanges(component: unknown): void;
  };
}
interface Notify74 {
  success(message: string, title?: string, options?: object): void;
  error(message: string, title?: string, options?: object): void;
  warning(message: string, title?: string, options?: object): void;
  info(message: string, title?: string, options?: object): void;
}
function component74<T extends object>(selector: string): Cypress.Chainable<T> {
  return cy
    .get(selector)
    .then(
      (el) =>
        (
          el[0].ownerDocument.defaultView! as unknown as Debug74
        ).ng.getComponent(el[0]) as T
    ) as Cypress.Chainable<T>;
}
function session74(w: Window) {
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
function box74(el: HTMLElement) {
  const b = el.getBoundingClientRect();
  expect(b.width).greaterThan(0);
  expect(b.left).at.least(-1);
  expect(b.right).at.most(el.ownerDocument.defaultView!.innerWidth + 1);
  expect(el.scrollWidth).at.most(el.clientWidth + 1);
}
function paint74(el: HTMLElement) {
  const c = el.ownerDocument.createElement('canvas').getContext('2d')!;
  c.fillStyle =
    el.ownerDocument.defaultView!.getComputedStyle(el).backgroundColor;
  c.fillRect(0, 0, 1, 1);
  return Array.from(c.getImageData(0, 0, 1, 1).data);
}
describe('DW-7.4 shared feedback on real consumers (synthetic HTTP only)', () => {
  beforeEach(() => {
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
    cy.intercept('GET', '**/api/companie/987654', {
      data: {
        companyId: 987654,
        companyName: 'Synthetic company',
        sizeRange: '1-10',
      },
    });
  });
  it('renders card skeletons immediately and replaces them with the genuine empty state', () => {
    cy.intercept('GET', '**/api/jobs/latest*', {
      delay: 1500,
      body: { data: [] },
    }).as('latest74');
    cy.visit('/');
    cy.get('app-latest-jobs app-feedback[data-kind=loading]')
      .should('be.visible')
      .within(() => {
        cy.get('[role=status]').should('have.length', 1);
        cy.get('app-spinner').should('have.attr', 'aria-hidden', 'true');
        cy.get('.dw-feedback__placeholder').should('have.length', 3);
        cy.get('app-skeleton').each((el) => {
          expect(el.attr('aria-hidden')).equal('true');
          expect(el[0].getBoundingClientRect().height).greaterThan(0);
        });
      });
    cy.wait('@latest74');
    cy.get('app-latest-jobs app-feedback[data-kind=loading]').should(
      'not.exist'
    );
    cy.get('app-latest-jobs app-feedback[data-kind=empty]')
      .should('contain.text', 'لا توجد وظائف')
      .find('app-icon')
      .should((el) =>
        expect(getComputedStyle(el[0]).maskImage).contain('/package.svg')
      );
  });
  it('announces a failed public request as an error, never as empty results', () => {
    cy.intercept('GET', '**/api/jobs/latest*', {
      statusCode: 503,
      body: {},
    }).as('failure74');
    cy.visit('/');
    cy.wait('@failure74');
    cy.get('app-latest-jobs app-feedback[data-kind=error]')
      .should('be.visible')
      .find('[role=alert]')
      .should('not.be.empty');
    cy.get('app-latest-jobs app-feedback[data-kind=empty]').should('not.exist');
  });
  it('retains safe explicit retry, avoids automatic retries and keeps keyboard focus', () => {
    let calls = 0;
    cy.intercept('GET', '**/api/companie?*', (req) => {
      calls++;
      req.reply(
        calls === 1
          ? { statusCode: 503, body: {} }
          : { companies: [], totalCount: 0, totalPages: 1 }
      );
    }).as('companies74');
    cy.visit('/user/companies', { onBeforeLoad: session74 });
    cy.wait('@companies74');
    cy.get('app-feedback[data-kind=error] [feedbackAction]')
      .should('have.attr', 'type', 'button')
      .focus()
      .should('be.focused');
    cy.then(() => expect(calls).equal(1));
    cy.get('app-feedback [feedbackAction]').type(' ');
    cy.wait('@companies74');
    cy.get('app-feedback[data-kind=error]').should('not.exist');
    cy.get('app-feedback[data-kind=empty]').should('be.visible');
    cy.then(() => expect(calls).equal(2));
  });
  it('preserves loading geometry of profile rectangles and announces once', () => {
    cy.intercept('GET', '**/api/profiles/me', {
      delay: 1800,
      body: {
        data: {
          userId: 987654,
          fullName: 'Synthetic profile',
          skills: [],
          languages: [],
        },
      },
    }).as('profile74');
    cy.visit('/user/987654/dashboard/profile', { onBeforeLoad: session74 });
    cy.get('.uprofe .skeleton')
      .should('have.attr', 'role', 'status')
      .within(() => {
        cy.get('.dw-visually-hidden').should((el) => {
          expect(el[0].getBoundingClientRect().width).equal(1);
          expect(getComputedStyle(el[0]).clipPath).equal('inset(50%)');
        });
        cy.get('.sk-head').should((el) =>
          expect(el[0].getBoundingClientRect().height).equal(80)
        );
        cy.get('.sk-row')
          .should('have.length', 3)
          .each((el) => expect(el[0].getBoundingClientRect().height).equal(20));
      });
    cy.wait('@profile74');
    cy.get('.uprofe .skeleton').should('not.exist');
  });
  it('keeps compact table empty states within the original spanning cell', () => {
    cy.visit('/admin/users', { onBeforeLoad: session74 });
    cy.get('td app-feedback[data-kind=empty]')
      .should('be.visible')
      .then((el) => {
        expect(el.parent().attr('colspan')).equal('5');
        expect(el.hasClass('dw-feedback--compact')).equal(true);
        box74(el[0]);
      });
  });
  it('shows inline authentication failures with a single alert and semantic colors', () => {
    cy.visit('/login');
    component74<{ errorMessage: string }>('app-login-form').then((c) => {
      c.errorMessage = 'تعذر تسجيل الدخول';
      cy.window().then((w) => (w as unknown as Debug74).ng.applyChanges(c));
    });
    cy.get('app-feedback.dw-feedback--inline[data-kind=error]')
      .should('be.visible')
      .then((el) => {
        expect(paint74(el[0])).not.deep.equal([255, 255, 255, 255]);
        box74(el[0]);
      })
      .find('[role=alert]')
      .should('have.length', 1)
      .and('contain.text', 'تعذر تسجيل الدخول');
  });
  for (const width of [320, 768, 1366])
    it(`renders all toast types at ${width}px without overflow in RTL and LTR`, () => {
      cy.viewport(width, 900);
      cy.visit('/forget-password');
      component74<{ notify: Notify74 }>('app-forgot-password').then((c) => {
        for (const kind of ['success', 'error', 'warning', 'info'] as const)
          c.notify[kind](
            kind === 'info'
              ? 'English notification'
              : 'إشعار تجريبي طويل للتحقق من عرض الرسالة بشكل صحيح دون تجاوز الشاشة ' +
                  kind,
            '',
            { disableTimeOut: true, tapToDismiss: false }
          );
      });
      cy.get('.dw-toast')
        .should('have.length', 4)
        .each((el) => {
          box74(el[0]);
          const s = getComputedStyle(el[0]);
          expect(s.fontFamily).contain('Tajawal');
          expect(s.display).equal('grid');
          const colors: Record<string, number[]> = {
            success: [48, 184, 103],
            error: [220, 38, 38],
            warning: [245, 158, 11],
            info: [0, 52, 167],
          };
          const kind = el.hasClass('toast-success')
            ? 'success'
            : el.hasClass('toast-error')
            ? 'error'
            : el.hasClass('toast-warning')
            ? 'warning'
            : 'info';
          const ratio =
            kind === 'warning' ? 0.13 : kind === 'info' ? 0.09 : 0.11;
          expect(paint74(el[0])).deep.equal([
            ...colors[kind].map((v) =>
              Math.round(v * ratio + 255 * (1 - ratio))
            ),
            255,
          ]);
          expect(el.attr('role')).equal(
            el.hasClass('toast-error') ? 'alert' : 'status'
          );
          expect(el.find('[aria-live]').length).equal(0);
        });
      cy.get('.toast-success').should('have.css', 'direction', 'rtl');
      cy.get('.toast-info').should('have.css', 'direction', 'ltr');
      cy.get('.dw-toast__icon').should((icons) => {
        for (const el of icons) {
          expect(el.getBoundingClientRect().width).equal(
            width <= 600 ? 21 : 25
          );
          expect(getComputedStyle(el).borderRadius).equal('50%');
        }
      });
      cy.get('.dw-toast-container').should((el) => {
        expect(el[0].getBoundingClientRect().width).equal(
          width <= 600 ? width - 24 : 360
        );
        expect(getComputedStyle(el[0]).top).equal(
          width <= 600 ? '16px' : '24px'
        );
      });
      cy.screenshot('dw74-toasts-' + width, { capture: 'viewport' });
      cy.get('.toast-close-button').first().focus().type(' ');
      cy.get('.dw-toast').should('have.length', 3);
    });
  it('keeps loading feedback within mobile/tablet/desktop boundaries and follows local direction', () => {
    cy.intercept('GET', '**/api/jobs/latest*', { data: [] });
    cy.visit('/');
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const dir of ['rtl', 'ltr']) {
        cy.get('app-latest-jobs .jobs-section').invoke('css', 'direction', dir);
        cy.get('app-latest-jobs app-feedback').scrollIntoView().should((el) => {
          box74(el[0]);
          expect(getComputedStyle(el[0]).direction).equal(dir);
        });
        cy.screenshot(`dw74-empty-${width}-${dir}`, { capture: 'viewport' });
      }
    }
  });
  it('respects reduced motion for spinner, skeleton and toast without changing timeout behavior', () => {
    cy.then(() =>
      Cypress.automation('remote:debugger:protocol', {
        command: 'Emulation.setEmulatedMedia',
        params: {
          features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
        },
      })
    );
    cy.intercept('GET', '**/api/jobs/latest*', {
      delay: 1800,
      body: { data: [] },
    });
    cy.visit('/');
    cy.get('app-latest-jobs app-spinner').should(
      'have.css',
      'animation-name',
      'none'
    );
    cy.get('app-latest-jobs app-skeleton')
      .first()
      .should('have.css', 'background-image', 'none');
    cy.visit('/forget-password');
    component74<{ notify: Notify74 }>('app-forgot-password').then((c) =>
      c.notify.success('Reduced motion', '', { disableTimeOut: true })
    );
    cy.get('.dw-toast').should('have.css', 'animation-name', 'none');
    cy.then(() =>
      Cypress.automation('remote:debugger:protocol', {
        command: 'Emulation.setEmulatedMedia',
        params: { features: [] },
      })
    );
  });
  it('replaces list skeletons with a real empty team without moving keyboard focus', () => {
    cy.intercept('GET', '**/api/companie/987654/team/paged*', {
      delay: 1500,
      body: { data: { items: [], totalCount: 0 } },
    }).as('team74');
    cy.visit('/company/987654/dashboard/team', { onBeforeLoad: session74 });
    cy.get('app-feedback[data-kind=loading] [data-layout=list]')
      .should('be.visible')
      .find('.dw-feedback__placeholder')
      .should('have.length', 3);
    cy.get('app-feedback app-skeleton.dw-skeleton--circle').each((el) =>
      expect(el[0].getBoundingClientRect().width).equal(32)
    );
    cy.get('.toolbar input').first().focus();
    cy.wait('@team74');
    cy.get('.toolbar input').first().should('be.focused');
    cy.get('app-feedback[data-kind=empty]').should('be.visible');
  });
  it('preserves busy submit state and existing recovery response without duplicate spinners', () => {
    cy.intercept('POST', '**/api/auth/forgot-password', {
      delay: 1200,
      body: { success: true, message: 'Synthetic recovery response' },
    }).as('recovery74');
    cy.visit('/forget-password');
    cy.get('input[type=email]').type('feedback@example.invalid');
    cy.get('button[type=submit]')
      .click()
      .should('be.disabled')
      .and('have.attr', 'aria-busy', 'true')
      .find('app-spinner')
      .should('have.length', 1)
      .and('be.visible');
    cy.wait('@recovery74');
    cy.get('button[type=submit]')
      .should('not.be.disabled')
      .and('have.attr', 'aria-busy', 'false')
      .find('app-spinner')
      .should('not.exist');
  });
  it('renders bounded table skeleton rows then restores the original table cell contract', () => {
    cy.intercept('POST', '**/api/admin/users/list', {
      delay: 1500,
      body: { items: [], totalCount: 0 },
    }).as('table74');
    cy.visit('/admin/users', { onBeforeLoad: session74 });
    cy.get('app-feedback[data-kind=loading] [data-layout=table]')
      .should('be.visible')
      .within(() => {
        cy.get('.dw-feedback__placeholder')
          .should('have.length', 3)
          .each((row) => {
            expect(row.find('app-skeleton').length).equal(5);
            expect(row[0].getBoundingClientRect().height).at.least(44);
            box74(row[0]);
          });
      });
    cy.wait('@table74');
    cy.get('app-feedback[data-kind=loading]').should('not.exist');
    cy.get('td[colspan=5] app-feedback[data-kind=empty]').should('be.visible');
  });
});
