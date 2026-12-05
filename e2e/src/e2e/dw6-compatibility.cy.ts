interface ToastApi {
  success(message: string, title?: string, options?: ToastOptions): void;
  error(message: string, title?: string, options?: ToastOptions): void;
  warning(message: string, title?: string, options?: ToastOptions): void;
  info(message: string, title?: string, options?: ToastOptions): void;
}
interface ToastOptions { disableTimeOut?: boolean; positionClass?: string; timeOut?: number; extendedTimeOut?: number; tapToDismiss?: boolean; enableHtml?: boolean }
interface DebugWindow extends Window { ng: { getComponent(element: Element): unknown } }

function notificationApi() {
  return cy.window({ log: false }).then(window => {
    const element = window.document.querySelector('app-forgot-password');
    expect(Boolean(element), 'notification consumer is mounted').to.equal(true);
    return ((window as unknown as DebugWindow).ng.getComponent(element!) as { notify: ToastApi }).notify;
  });
}

describe('DW-6 Angular compatibility smoke (synthetic network only)', () => {
  beforeEach(() => {
    cy.intercept('**/api/**', { statusCode: 200, body: { success: true, data: [], items: [], totalCount: 0 } });
    cy.intercept('**/hubs/**', { statusCode: 503, body: {} });
    cy.visit('/forget-password');
    cy.get('app-forgot-password input[type=email]').should('be.visible');
  });

  it('preserves stacked toast types, placement, CSS, duplicates, sanitized HTML and close interaction', () => {
    notificationApi().then(api => {
      api.success('Synthetic success', 'Title', { timeOut: 0, disableTimeOut: true });
      api.error('Synthetic error', '', { timeOut: 0, disableTimeOut: true });
      api.warning('Synthetic warning', '', { timeOut: 0, disableTimeOut: true });
      api.info('<b>Formatted</b><img src=x onerror="throw 1">', '', { timeOut: 0, disableTimeOut: true });
      api.success('Synthetic success', 'Duplicate', { timeOut: 0, disableTimeOut: true });
    });
    cy.get('.ngx-toastr').should('have.length', 4);
    cy.get('.toast-top-center').should('have.css', 'top', '24px');
    cy.get('.toast-success').should('have.css', 'width', '360px').then(element => {
      const canvas = element[0].ownerDocument.createElement('canvas');
      const context = canvas.getContext('2d')!;
      context.fillStyle = getComputedStyle(element[0]).backgroundColor; context.fillRect(0, 0, 1, 1);
      expect(Array.from(context.getImageData(0, 0, 1, 1).data)).to.deep.equal([232, 247, 238, 255]);
    });
    cy.get('.toast-info .toast-message b').should('have.text', 'Formatted');
    cy.get('.toast-info .toast-message img').should('not.have.attr', 'onerror');
    for (let remaining = 3; remaining >= 0; remaining--) {
      cy.get('.toast-close-button').first().click({ force: true });
      cy.get('.ngx-toastr').should('have.length', remaining);
    }
    cy.get('.ngx-toastr').should('not.exist');
    notificationApi().then(api => {
      for (const positionClass of ['toast-top-right', 'toast-top-left', 'toast-top-center', 'toast-bottom-right', 'toast-bottom-left', 'toast-bottom-center']) {
        api.info(positionClass, '', { timeOut: 0, disableTimeOut: true, positionClass });
      }
    });
    cy.get('.toast-container').should('have.length', 6);
    for (let remaining = 5; remaining >= 0; remaining--) {
      cy.get('.toast-close-button').first().click({ force: true });
      cy.get('.ngx-toastr').should('have.length', remaining);
    }
    cy.get('.ngx-toastr').should('not.exist');
  });

  it('preserves progress, hover pause, the 2-second extended timeout and tap dismissal', () => {
    notificationApi().then(api => api.success('Hover fixture'));
    cy.get('.toast-success .toast-progress').should('be.visible');
    cy.get('.toast-success').trigger('mouseenter');
    cy.wait(3400);
    cy.get('.toast-success').should('be.visible').trigger('mouseleave');
    cy.get('.toast-success', { timeout: 3500 }).should('not.exist');
    notificationApi().then(api => api.info('Tap fixture', '', { timeOut: 0, disableTimeOut: true }));
    cy.get('.toast-info').click();
    cy.get('.toast-info').should('not.exist');
  });

  it('preserves default success/error timeouts without a blocking modal', () => {
    notificationApi().then(api => { api.success('Timed success'); api.error('Timed error'); });
    cy.get('.toast-success').should('be.visible');
    cy.get('.toast-error').should('be.visible');
    cy.get('.swal2-container').should('not.exist');
    cy.get('.toast-success', { timeout: 4300 }).should('not.exist');
    cy.get('.toast-error', { timeout: 5500 }).should('not.exist');
  });

  it('keeps recovery validation and authenticates no public recovery request', () => {
    cy.get('button[type=submit]').click();
    cy.get('input[type=email]').should('have.class', 'ng-invalid');
    cy.intercept('POST', '**/api/auth/forgot-password', request => {
      expect(Boolean(request.headers['authorization']), 'public recovery has no bearer token').to.equal(false);
      request.reply({ statusCode: 200, body: { code: 'RESET_SENT', message: 'Synthetic recovery response' } });
    }).as('recovery');
    cy.get('input[type=email]').type('dw6@example.invalid', { log: false });
    cy.get('button[type=submit]').click();
    cy.wait('@recovery');
    cy.get('.toast-success').should('contain.text', 'تم إرسال رابط إعادة التعيين');
  });

  it('retains anonymous route guards for user, company and administrator pages', () => {
    for (const route of ['/user/home', '/company/home', '/admin']) {
      cy.visit(route);
      cy.location('pathname').should('match', /\/login|\/$/);
    }
  });
});


describe('DW-6 synthetic authenticated navigation', () => {
  for (const [name, roles, expected, remember] of [
    ['applicant', [{ roleName: 'User', roleScope: 'System' }], '/user/home', false],
    ['owner', [{ roleName: 'User', roleScope: 'System' }, { roleName: 'Owner', roleScope: 'Company', companyId: 987654 }], '/company/home', true],
    ['administrator', [{ roleName: 'Admin', roleScope: 'System' }], '/admin/control-panel', false],
  ] as const) {
    it(`retains ${name} login, storage selection and authorized navigation`, () => {
      // Unsigned synthetic browser-only fixture; every API/hub request is intercepted.
      const token = `${btoa('{}')}.${btoa(JSON.stringify({ sub: '987654', exp: Math.floor(Date.now() / 1000) + 600 }))}.fixture`;
      cy.intercept('**/api/**', { statusCode: 200, body: { success: true, data: [], items: [], totalCount: 0 } });
      cy.intercept('**/hubs/**', { statusCode: 503, body: {} });
      cy.intercept('POST', '**/api/auth/login', request => {
        expect(Boolean(request.headers['authorization'])).to.equal(false);
        request.reply({ success: true, data: { userId: 987654, fullName: 'Synthetic fixture', token, roles } });
      }).as('login');
      cy.visit('/login');
      cy.get('#email').type('dw6@example.invalid', { log: false });
      cy.get('#password').type('browser-only-fixture', { log: false });
      if (remember) cy.get('#remember').check();
      cy.get('button[type=submit]').click();
      cy.wait('@login');
      cy.location('pathname').should('equal', expected);
      cy.window({ log: false }).then(window => {
        const keep = remember ? window.localStorage : window.sessionStorage;
        const drop = remember ? window.sessionStorage : window.localStorage;
        expect(Boolean(keep.getItem('authToken')), 'selected storage is populated').to.equal(true);
        expect(Boolean(drop.getItem('authToken')), 'other storage is clear').to.equal(false);
      });
    });
  }
});


describe('DW-6 synthetic private resume workflow', () => {
  it('uploads a PDF and downloads it through authenticated XHR rather than its supplied path', () => {
    cy.intercept('**/api/**', { statusCode: 200, body: { success: true, data: [], items: [], totalCount: 0 } });
    cy.intercept('**/hubs/**', { statusCode: 503, body: {} });
    cy.intercept('GET', '**/api/profiles/completeness', { percentage: 100, missingFields: [] });
    cy.intercept('GET', '**/api/profiles/me', { data: {
      userId: 987654, fullName: 'Synthetic fixture', email: 'dw6@example.invalid',
      employmentStatus: 'Not Set', skills: [], languages: [], resumePath: '/private-resume/fixture.pdf'
    } });
    cy.intercept('GET', '**/api/resumes/profile/987654', request => {
      expect(Boolean(request.headers['authorization']), 'private download receives bearer').to.equal(true);
      request.reply({ headers: { 'content-type': 'application/pdf' }, body: '%PDF-1.7\n%%EOF' });
    }).as('resumeDownload');
    cy.intercept('POST', '**/api/profiles/987654/resume-upload', request => {
      expect(Boolean(request.headers['authorization']), 'upload receives bearer').to.equal(true);
      expect(String(request.headers['content-type'])).to.contain('multipart/form-data');
      request.reply({ data: { url: '/private-resume/new-fixture.pdf' } });
    }).as('resumeUpload');
    cy.visit('/user/987654/dashboard/profile', { onBeforeLoad(window) {
      const token = `${btoa('{}')}.${btoa(JSON.stringify({ sub: '987654', exp: Math.floor(Date.now() / 1000) + 600 }))}.fixture`;
      window.sessionStorage.setItem('authToken', token);
      window.sessionStorage.setItem('roles', JSON.stringify([{ roleName: 'User', roleScope: 'System' }]));
    } });
    cy.contains('app-user-profile a', 'عرض السيرة').click();
    cy.wait('@resumeDownload');
    cy.get('app-user-profile button[aria-label="تعديل"]').click();
    cy.get('app-user-profile input[type=file][accept=".pdf,.docx"]').selectFile({
      contents: Cypress.Buffer.from('%PDF-1.7\n%%EOF'), fileName: 'synthetic.pdf', mimeType: 'application/pdf'
    }, { force: true });
    cy.wait('@resumeUpload');
    cy.get('.toast-success').should('contain.text', 'تم تحديث السيرة الذاتية');
  });
});
