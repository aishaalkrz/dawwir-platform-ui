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
  companyUserId: 987656,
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


function actionGeometry752(table: HTMLElement, width: number, direction: string) {
  const expected:Record<string,[string,string]>={details:['eye','--dw-color-primary'],edit:['edit','--dw-color-success'],delete:['trash','--dw-color-danger'],deactivate:['ban','--dw-color-warning-text'],activate:['check','--dw-color-success']};
  for(const button of table.querySelectorAll<HTMLButtonElement>('button[data-action]')) {
    if(!button.getClientRects().length)continue;
    const [name,token]=button.dataset['action']==='save'?[button.getAttribute('aria-pressed')==='true'?'bookmarkFilled':'bookmark','--dw-color-primary']:expected[button.dataset['action']!];
    const icon=button.querySelector<HTMLElement>('app-icon')!,label=button.querySelector<HTMLElement>('.dw-button__responsive-label')!;
    const w=button.ownerDocument.defaultView!,style=w.getComputedStyle(button),b=button.getBoundingClientRect(),i=icon.getBoundingClientRect();
    expect(button.classList.contains('dw-button--table')).equal(true);
    expect(button.getAttribute('aria-label')?.trim()).not.equal('');
    expect(w.getComputedStyle(icon).maskImage).contain('/'+name+'.svg');
    expect(style.color).equal(color751(w,token));
    expect(style.borderColor).equal(color751(w,token));
    expect(style.borderRadius).equal('8px');
    expect(b.height).equal(34);expect(i.width).equal(16);
    expect(Math.abs((i.top+i.bottom-b.top-b.bottom)/2),'centered action icon').at.most(1);
    expect(getComputedStyle(button.closest('td')!).display).not.match(/flex/);
    if(width<640 || button.dataset['action']==='save'){expect(b.width).equal(34);if(label)expect(w.getComputedStyle(label).display).equal('none');expect(Math.abs((i.left+i.right-b.left-b.right)/2)).at.most(1);}
    else {expect(w.getComputedStyle(label).display).not.equal('none');const l=label.getBoundingClientRect();expect(direction==='rtl'?i.left-l.right:l.left-i.right,'logical-start icon gap').closeTo(8,1);}
  }
}

const observations751: unknown[] = [];
function color751(w: Window, token: string) {
  const el = w.document.createElement('span');
  el.style.color = `var(${token})`;
  w.document.body.append(el);
  const color = w.getComputedStyle(el).color;
  el.remove();
  return color;
}
interface Confirmation751 {
  confirm(
    message: string,
    title?: string,
    options?: {
      variant?: 'default' | 'danger' | 'warning' | 'success';
      confirmLabel?: string;
      entity?: {name:string; details?:string[]; icon?:'user'};
      warning?:string;
    }
  ): Promise<boolean>;
}
describe('DW-7.5.1 native row dividers and reference semantic confirmations', () => {
  beforeEach(() => {
    fixtures75();
    const secondUser = {
      ...user75,
      userId: 987658,
      fullName: 'Synthetic second row',
      email: 'second@example.invalid',
    };
    const secondJob = {
      ...job75,
      jobId: 987658,
      title: 'Synthetic second job',
    };
    const secondCompany = {
      ...company75,
      companyId: 987658,
      companyName: 'Synthetic second company',
    };
    cy.intercept('POST', '**/api/admin/users/list', {
      items: [user75, secondUser],
      totalCount: 200,
    });
    cy.intercept('POST', '**/api/admin/companies/list', {
      items: [company75, secondCompany],
      totalCount: 40,
    });
    cy.intercept('GET', '**/api/companies/987654/jobs*', {
      data: { items: [job75, secondJob], totalCount: 40 },
    });
    cy.intercept('GET', '**/api/users/me/saved-jobs', {
      data: [job75, secondJob],
    });
    cy.intercept('GET', '**/api/orders/me/summaries', [
      order75,
      { ...order75, orderId: 987658 },
    ]);
    cy.intercept('GET', '**/api/companie/987654/team/paged*', {
      data: {
        items: [
          member75,
          { ...member75, companyUserId: 987659, userId: 987658 },
        ],
        totalCount: 200,
      },
    });
    cy.intercept('GET', '**/api/admin/companies/987654', {
      ...company75,
      members: [...company75.members, { ...secondUser, roleName: 'User' }],
    });
    cy.intercept('GET', '**/api/admin/dashboard/top-companies*', [
      { ...company75, ownersCount: 1, employeesCount: 1, openJobsCount: 1 },
      { ...secondCompany, ownersCount: 1, employeesCount: 1, openJobsCount: 1 },
    ]);
  });
  it('aligns admin users dividers through native cells in RTL/LTR and responsive layouts', () => {
    cy.visit('/admin/users', { onBeforeLoad: session75 });
    cy.get('app-table tbody tr').should('have.length.at.least', 2);
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const direction of ['rtl', 'ltr']) {
        cy.get('app-table').invoke('css', 'direction', direction);
        cy.get('app-table tbody tr')
          .filter(':visible')
          .first()
          .should((row) => {
            const tr = row[0],
              r = tr.getBoundingClientRect(),
              cells = [...tr.querySelectorAll('td')].filter(
                (td) => td.getClientRects().length > 0
              );
            expect(cells.length).greaterThan(0);
            for (const td of cells) {
              const style = getComputedStyle(td);
              expect(style.display, 'native cell ' + td.className).not.match(
                /flex/
              );
              if (getComputedStyle(tr).display === 'table-row') {
                expect(style.display).equal('table-cell');
                expect(
                  Math.abs(td.getBoundingClientRect().bottom - r.bottom),
                  'continuous bottom border ' + td.className
                ).at.most(0.75);
                expect(
                  Math.abs(td.getBoundingClientRect().top - r.top)
                ).at.most(0.75);
              }
            }
            const widths = cells.map(
              (td) => getComputedStyle(td).borderBottomWidth
            );
            if (getComputedStyle(tr).display === 'table-row') {
              expect(new Set(widths).size, 'same border width').equal(1);
              expect(widths[0], 'visible inter-row divider').equal('1px');
            }
            observations751.push({
              table: 'admin users',
              width,
              direction,
              displays: cells.map((td) => getComputedStyle(td).display),
              bottoms: cells.map((td) => td.getBoundingClientRect().bottom),
            });
          });
        cy.get('app-table').should((table) => {
          actionGeometry752(table[0],width,direction);
          for (const group of table[0].querySelectorAll<HTMLElement>(
            '.dw-table-action-group,div.dw-data-table__actions'
          )) {
            expect(getComputedStyle(group).display).equal('flex');
            expect(getComputedStyle(group).alignItems).equal('center');
            const td = group.closest('td')!,
              r = td.getBoundingClientRect(),
              g = group.getBoundingClientRect();
            if (getComputedStyle(td).display === 'table-cell')
              expect(
                Math.abs((r.top + r.bottom - g.top - g.bottom) / 2),
                'vertically centered actions'
              ).at.most(1);
          }
        });
      }
    }
    cy.get('app-table').scrollIntoView();
    cy.screenshot('dw751-admin users', { capture: 'viewport' });
  });
  it('aligns admin companies dividers through native cells in RTL/LTR and responsive layouts', () => {
    cy.visit('/admin/companies', { onBeforeLoad: session75 });
    cy.get('app-table tbody tr').should('have.length.at.least', 2);
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const direction of ['rtl', 'ltr']) {
        cy.get('app-table').invoke('css', 'direction', direction);
        cy.get('app-table tbody tr')
          .filter(':visible')
          .first()
          .should((row) => {
            const tr = row[0],
              r = tr.getBoundingClientRect(),
              cells = [...tr.querySelectorAll('td')].filter(
                (td) => td.getClientRects().length > 0
              );
            expect(cells.length).greaterThan(0);
            for (const td of cells) {
              const style = getComputedStyle(td);
              expect(style.display, 'native cell ' + td.className).not.match(
                /flex/
              );
              if (getComputedStyle(tr).display === 'table-row') {
                expect(style.display).equal('table-cell');
                expect(
                  Math.abs(td.getBoundingClientRect().bottom - r.bottom),
                  'continuous bottom border ' + td.className
                ).at.most(0.75);
                expect(
                  Math.abs(td.getBoundingClientRect().top - r.top)
                ).at.most(0.75);
              }
            }
            const widths = cells.map(
              (td) => getComputedStyle(td).borderBottomWidth
            );
            if (getComputedStyle(tr).display === 'table-row') {
              expect(new Set(widths).size, 'same border width').equal(1);
              expect(widths[0], 'visible inter-row divider').equal('1px');
            }
            observations751.push({
              table: 'admin companies',
              width,
              direction,
              displays: cells.map((td) => getComputedStyle(td).display),
              bottoms: cells.map((td) => td.getBoundingClientRect().bottom),
            });
          });
        cy.get('app-table').should((table) => {
          actionGeometry752(table[0],width,direction);
          for (const group of table[0].querySelectorAll<HTMLElement>(
            '.dw-table-action-group,div.dw-data-table__actions'
          )) {
            expect(getComputedStyle(group).display).equal('flex');
            expect(getComputedStyle(group).alignItems).equal('center');
            const td = group.closest('td')!,
              r = td.getBoundingClientRect(),
              g = group.getBoundingClientRect();
            if (getComputedStyle(td).display === 'table-cell')
              expect(
                Math.abs((r.top + r.bottom - g.top - g.bottom) / 2),
                'vertically centered actions'
              ).at.most(1);
          }
        });
      }
    }
    cy.get('app-table').scrollIntoView();
    cy.screenshot('dw751-admin companies', { capture: 'viewport' });
  });
  it('aligns company jobs dividers through native cells in RTL/LTR and responsive layouts', () => {
    cy.visit('/company/987654/dashboard/jobs', { onBeforeLoad: session75 });
    cy.get('app-table tbody tr').should('have.length.at.least', 2);
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const direction of ['rtl', 'ltr']) {
        cy.get('app-table').invoke('css', 'direction', direction);
        cy.get('app-table tbody tr')
          .filter(':visible')
          .first()
          .should((row) => {
            const tr = row[0],
              r = tr.getBoundingClientRect(),
              cells = [...tr.querySelectorAll('td')].filter(
                (td) => td.getClientRects().length > 0
              );
            expect(cells.length).greaterThan(0);
            for (const td of cells) {
              const style = getComputedStyle(td);
              expect(style.display, 'native cell ' + td.className).not.match(
                /flex/
              );
              if (getComputedStyle(tr).display === 'table-row') {
                expect(style.display).equal('table-cell');
                expect(
                  Math.abs(td.getBoundingClientRect().bottom - r.bottom),
                  'continuous bottom border ' + td.className
                ).at.most(0.75);
                expect(
                  Math.abs(td.getBoundingClientRect().top - r.top)
                ).at.most(0.75);
              }
            }
            const widths = cells.map(
              (td) => getComputedStyle(td).borderBottomWidth
            );
            if (getComputedStyle(tr).display === 'table-row') {
              expect(new Set(widths).size, 'same border width').equal(1);
              expect(widths[0], 'visible inter-row divider').equal('1px');
            }
            observations751.push({
              table: 'company jobs',
              width,
              direction,
              displays: cells.map((td) => getComputedStyle(td).display),
              bottoms: cells.map((td) => td.getBoundingClientRect().bottom),
            });
          });
        cy.get('app-table').should((table) => {
          actionGeometry752(table[0],width,direction);
          for (const group of table[0].querySelectorAll<HTMLElement>(
            '.dw-table-action-group,div.dw-data-table__actions'
          )) {
            expect(getComputedStyle(group).display).equal('flex');
            expect(getComputedStyle(group).alignItems).equal('center');
            const td = group.closest('td')!,
              r = td.getBoundingClientRect(),
              g = group.getBoundingClientRect();
            if (getComputedStyle(td).display === 'table-cell')
              expect(
                Math.abs((r.top + r.bottom - g.top - g.bottom) / 2),
                'vertically centered actions'
              ).at.most(1);
          }
        });
      }
    }
    cy.get('app-table').scrollIntoView();
    cy.screenshot('dw751-company jobs', { capture: 'viewport' });
  });
  it('aligns applications dividers through native cells in RTL/LTR and responsive layouts', () => {
    cy.visit('/company/987654/dashboard/orders', { onBeforeLoad: session75 });
    cy.get('app-table tbody tr').should('have.length.at.least', 2);
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const direction of ['rtl', 'ltr']) {
        cy.get('app-table').invoke('css', 'direction', direction);
        cy.get('app-table tbody tr')
          .filter(':visible')
          .first()
          .should((row) => {
            const tr = row[0],
              r = tr.getBoundingClientRect(),
              cells = [...tr.querySelectorAll('td')].filter(
                (td) => td.getClientRects().length > 0
              );
            expect(cells.length).greaterThan(0);
            for (const td of cells) {
              const style = getComputedStyle(td);
              expect(style.display, 'native cell ' + td.className).not.match(
                /flex/
              );
              if (getComputedStyle(tr).display === 'table-row') {
                expect(style.display).equal('table-cell');
                expect(
                  Math.abs(td.getBoundingClientRect().bottom - r.bottom),
                  'continuous bottom border ' + td.className
                ).at.most(0.75);
                expect(
                  Math.abs(td.getBoundingClientRect().top - r.top)
                ).at.most(0.75);
              }
            }
            const widths = cells.map(
              (td) => getComputedStyle(td).borderBottomWidth
            );
            if (getComputedStyle(tr).display === 'table-row') {
              expect(new Set(widths).size, 'same border width').equal(1);
              expect(widths[0], 'visible inter-row divider').equal('1px');
            }
            observations751.push({
              table: 'applications',
              width,
              direction,
              displays: cells.map((td) => getComputedStyle(td).display),
              bottoms: cells.map((td) => td.getBoundingClientRect().bottom),
            });
          });
        cy.get('app-table').should((table) => {
          actionGeometry752(table[0],width,direction);
          for (const group of table[0].querySelectorAll<HTMLElement>(
            '.dw-table-action-group,div.dw-data-table__actions'
          )) {
            expect(getComputedStyle(group).display).equal('flex');
            expect(getComputedStyle(group).alignItems).equal('center');
            const td = group.closest('td')!,
              r = td.getBoundingClientRect(),
              g = group.getBoundingClientRect();
            if (getComputedStyle(td).display === 'table-cell')
              expect(
                Math.abs((r.top + r.bottom - g.top - g.bottom) / 2),
                'vertically centered actions'
              ).at.most(1);
          }
        });
      }
    }
    cy.get('app-table').scrollIntoView();
    cy.screenshot('dw751-applications', { capture: 'viewport' });
  });
  it('aligns members dividers through native cells in RTL/LTR and responsive layouts', () => {
    cy.visit('/company/987654/dashboard/control-panel', {
      onBeforeLoad: session75,
    });
    cy.get('app-table tbody tr').should('have.length.at.least', 2);
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const direction of ['rtl', 'ltr']) {
        cy.get('app-table').invoke('css', 'direction', direction);
        cy.get('app-table tbody tr')
          .filter(':visible')
          .first()
          .should((row) => {
            const tr = row[0],
              r = tr.getBoundingClientRect(),
              cells = [...tr.querySelectorAll('td')].filter(
                (td) => td.getClientRects().length > 0
              );
            expect(cells.length).greaterThan(0);
            for (const td of cells) {
              const style = getComputedStyle(td);
              expect(style.display, 'native cell ' + td.className).not.match(
                /flex/
              );
              if (getComputedStyle(tr).display === 'table-row') {
                expect(style.display).equal('table-cell');
                expect(
                  Math.abs(td.getBoundingClientRect().bottom - r.bottom),
                  'continuous bottom border ' + td.className
                ).at.most(0.75);
                expect(
                  Math.abs(td.getBoundingClientRect().top - r.top)
                ).at.most(0.75);
              }
            }
            const widths = cells.map(
              (td) => getComputedStyle(td).borderBottomWidth
            );
            if (getComputedStyle(tr).display === 'table-row') {
              expect(new Set(widths).size, 'same border width').equal(1);
              expect(widths[0], 'visible inter-row divider').equal('1px');
            }
            observations751.push({
              table: 'members',
              width,
              direction,
              displays: cells.map((td) => getComputedStyle(td).display),
              bottoms: cells.map((td) => td.getBoundingClientRect().bottom),
            });
          });
        cy.get('app-table').should((table) => {
          actionGeometry752(table[0],width,direction);
          for (const group of table[0].querySelectorAll<HTMLElement>(
            '.dw-table-action-group,div.dw-data-table__actions'
          )) {
            expect(getComputedStyle(group).display).equal('flex');
            expect(getComputedStyle(group).alignItems).equal('center');
            const td = group.closest('td')!,
              r = td.getBoundingClientRect(),
              g = group.getBoundingClientRect();
            if (getComputedStyle(td).display === 'table-cell')
              expect(
                Math.abs((r.top + r.bottom - g.top - g.bottom) / 2),
                'vertically centered actions'
              ).at.most(1);
          }
        });
      }
    }
    cy.get('app-table').scrollIntoView();
    cy.screenshot('dw751-members', { capture: 'viewport' });
  });
  it('aligns seeker applications dividers through native cells in RTL/LTR and responsive layouts', () => {
    cy.visit('/user/987654/dashboard/control-panel', {
      onBeforeLoad: session75,
    });
    cy.get('app-table tbody tr').should('have.length.at.least', 2);
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const direction of ['rtl', 'ltr']) {
        cy.get('app-table').invoke('css', 'direction', direction);
        cy.get('app-table tbody tr')
          .filter(':visible')
          .first()
          .should((row) => {
            const tr = row[0],
              r = tr.getBoundingClientRect(),
              cells = [...tr.querySelectorAll('td')].filter(
                (td) => td.getClientRects().length > 0
              );
            expect(cells.length).greaterThan(0);
            for (const td of cells) {
              const style = getComputedStyle(td);
              expect(style.display, 'native cell ' + td.className).not.match(
                /flex/
              );
              if (getComputedStyle(tr).display === 'table-row') {
                expect(style.display).equal('table-cell');
                expect(
                  Math.abs(td.getBoundingClientRect().bottom - r.bottom),
                  'continuous bottom border ' + td.className
                ).at.most(0.75);
                expect(
                  Math.abs(td.getBoundingClientRect().top - r.top)
                ).at.most(0.75);
              }
            }
            const widths = cells.map(
              (td) => getComputedStyle(td).borderBottomWidth
            );
            if (getComputedStyle(tr).display === 'table-row') {
              expect(new Set(widths).size, 'same border width').equal(1);
              expect(widths[0], 'visible inter-row divider').equal('1px');
            }
            observations751.push({
              table: 'seeker applications',
              width,
              direction,
              displays: cells.map((td) => getComputedStyle(td).display),
              bottoms: cells.map((td) => td.getBoundingClientRect().bottom),
            });
          });
        cy.get('app-table').should((table) => {
          actionGeometry752(table[0],width,direction);
          for (const group of table[0].querySelectorAll<HTMLElement>(
            '.dw-table-action-group,div.dw-data-table__actions'
          )) {
            expect(getComputedStyle(group).display).equal('flex');
            expect(getComputedStyle(group).alignItems).equal('center');
            const td = group.closest('td')!,
              r = td.getBoundingClientRect(),
              g = group.getBoundingClientRect();
            if (getComputedStyle(td).display === 'table-cell')
              expect(
                Math.abs((r.top + r.bottom - g.top - g.bottom) / 2),
                'vertically centered actions'
              ).at.most(1);
          }
        });
      }
    }
    cy.get('app-table').scrollIntoView();
    cy.screenshot('dw751-seeker applications', { capture: 'viewport' });
  });
  it('aligns saved dividers through native cells in RTL/LTR and responsive layouts', () => {
    cy.visit('/user/987654/dashboard/jobs-saved', { onBeforeLoad: session75 });
    cy.get('app-table tbody tr').should('have.length.at.least', 2);
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const direction of ['rtl', 'ltr']) {
        cy.get('app-table').invoke('css', 'direction', direction);
        cy.get('app-table tbody tr')
          .filter(':visible')
          .first()
          .should((row) => {
            const tr = row[0],
              r = tr.getBoundingClientRect(),
              cells = [...tr.querySelectorAll('td')].filter(
                (td) => td.getClientRects().length > 0
              );
            expect(cells.length).greaterThan(0);
            for (const td of cells) {
              const style = getComputedStyle(td);
              expect(style.display, 'native cell ' + td.className).not.match(
                /flex/
              );
              if (getComputedStyle(tr).display === 'table-row') {
                expect(style.display).equal('table-cell');
                expect(
                  Math.abs(td.getBoundingClientRect().bottom - r.bottom),
                  'continuous bottom border ' + td.className
                ).at.most(0.75);
                expect(
                  Math.abs(td.getBoundingClientRect().top - r.top)
                ).at.most(0.75);
              }
            }
            const widths = cells.map(
              (td) => getComputedStyle(td).borderBottomWidth
            );
            if (getComputedStyle(tr).display === 'table-row') {
              expect(new Set(widths).size, 'same border width').equal(1);
              expect(widths[0], 'visible inter-row divider').equal('1px');
            }
            observations751.push({
              table: 'saved',
              width,
              direction,
              displays: cells.map((td) => getComputedStyle(td).display),
              bottoms: cells.map((td) => td.getBoundingClientRect().bottom),
            });
          });
        cy.get('app-table').should((table) => {
          actionGeometry752(table[0],width,direction);
          for (const group of table[0].querySelectorAll<HTMLElement>(
            '.dw-table-action-group,div.dw-data-table__actions'
          )) {
            expect(getComputedStyle(group).display).equal('flex');
            expect(getComputedStyle(group).alignItems).equal('center');
            const td = group.closest('td')!,
              r = td.getBoundingClientRect(),
              g = group.getBoundingClientRect();
            if (getComputedStyle(td).display === 'table-cell')
              expect(
                Math.abs((r.top + r.bottom - g.top - g.bottom) / 2),
                'vertically centered actions'
              ).at.most(1);
          }
        });
      }
    }
    cy.get('app-table').scrollIntoView();
    cy.screenshot('dw751-saved', { capture: 'viewport' });
  });
  it('aligns admin members dividers through native cells in RTL/LTR and responsive layouts', () => {
    cy.visit('/admin/companies/987654', { onBeforeLoad: session75 });
    cy.get('app-table tbody tr').should('have.length.at.least', 2);
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const direction of ['rtl', 'ltr']) {
        cy.get('app-table').invoke('css', 'direction', direction);
        cy.get('app-table tbody tr')
          .filter(':visible')
          .first()
          .should((row) => {
            const tr = row[0],
              r = tr.getBoundingClientRect(),
              cells = [...tr.querySelectorAll('td')].filter(
                (td) => td.getClientRects().length > 0
              );
            expect(cells.length).greaterThan(0);
            for (const td of cells) {
              const style = getComputedStyle(td);
              expect(style.display, 'native cell ' + td.className).not.match(
                /flex/
              );
              if (getComputedStyle(tr).display === 'table-row') {
                expect(style.display).equal('table-cell');
                expect(
                  Math.abs(td.getBoundingClientRect().bottom - r.bottom),
                  'continuous bottom border ' + td.className
                ).at.most(0.75);
                expect(
                  Math.abs(td.getBoundingClientRect().top - r.top)
                ).at.most(0.75);
              }
            }
            const widths = cells.map(
              (td) => getComputedStyle(td).borderBottomWidth
            );
            if (getComputedStyle(tr).display === 'table-row') {
              expect(new Set(widths).size, 'same border width').equal(1);
              expect(widths[0], 'visible inter-row divider').equal('1px');
            }
            observations751.push({
              table: 'admin members',
              width,
              direction,
              displays: cells.map((td) => getComputedStyle(td).display),
              bottoms: cells.map((td) => td.getBoundingClientRect().bottom),
            });
          });
        cy.get('app-table').should((table) => {
          actionGeometry752(table[0],width,direction);
          for (const group of table[0].querySelectorAll<HTMLElement>(
            '.dw-table-action-group,div.dw-data-table__actions'
          )) {
            expect(getComputedStyle(group).display).equal('flex');
            expect(getComputedStyle(group).alignItems).equal('center');
            const td = group.closest('td')!,
              r = td.getBoundingClientRect(),
              g = group.getBoundingClientRect();
            if (getComputedStyle(td).display === 'table-cell')
              expect(
                Math.abs((r.top + r.bottom - g.top - g.bottom) / 2),
                'vertically centered actions'
              ).at.most(1);
          }
        });
      }
    }
    cy.get('app-table').scrollIntoView();
    cy.screenshot('dw751-admin members', { capture: 'viewport' });
  });
  it('aligns widget dividers through native cells in RTL/LTR and responsive layouts', () => {
    cy.visit('/admin/control-panel', { onBeforeLoad: session75 });
    cy.get('app-table tbody tr').should('have.length.at.least', 2);
    for (const width of [320, 768, 1366]) {
      cy.viewport(width, 900);
      for (const direction of ['rtl', 'ltr']) {
        cy.get('app-table').invoke('css', 'direction', direction);
        cy.get('app-table tbody tr')
          .filter(':visible')
          .first()
          .should((row) => {
            const tr = row[0],
              r = tr.getBoundingClientRect(),
              cells = [...tr.querySelectorAll('td')].filter(
                (td) => td.getClientRects().length > 0
              );
            expect(cells.length).greaterThan(0);
            for (const td of cells) {
              const style = getComputedStyle(td);
              expect(style.display, 'native cell ' + td.className).not.match(
                /flex/
              );
              if (getComputedStyle(tr).display === 'table-row') {
                expect(style.display).equal('table-cell');
                expect(
                  Math.abs(td.getBoundingClientRect().bottom - r.bottom),
                  'continuous bottom border ' + td.className
                ).at.most(0.75);
                expect(
                  Math.abs(td.getBoundingClientRect().top - r.top)
                ).at.most(0.75);
              }
            }
            const widths = cells.map(
              (td) => getComputedStyle(td).borderBottomWidth
            );
            if (getComputedStyle(tr).display === 'table-row') {
              expect(new Set(widths).size, 'same border width').equal(1);
              expect(widths[0], 'visible inter-row divider').equal('1px');
            }
            observations751.push({
              table: 'widget',
              width,
              direction,
              displays: cells.map((td) => getComputedStyle(td).display),
              bottoms: cells.map((td) => td.getBoundingClientRect().bottom),
            });
          });
        cy.get('app-table').should((table) => {
          actionGeometry752(table[0],width,direction);
          for (const group of table[0].querySelectorAll<HTMLElement>(
            '.dw-table-action-group,div.dw-data-table__actions'
          )) {
            expect(getComputedStyle(group).display).equal('flex');
            expect(getComputedStyle(group).alignItems).equal('center');
            const td = group.closest('td')!,
              r = td.getBoundingClientRect(),
              g = group.getBoundingClientRect();
            if (getComputedStyle(td).display === 'table-cell')
              expect(
                Math.abs((r.top + r.bottom - g.top - g.bottom) / 2),
                'vertically centered actions'
              ).at.most(1);
          }
        });
      }
    }
    cy.get('app-table').scrollIntoView();
    cy.screenshot('dw751-widget', { capture: 'viewport' });
  });

  for (const [variant, background, ink, icon] of [
    ['default', '--dw-color-primary', '--dw-color-primary', 'info'],
    ['danger', '--dw-color-surface', '--dw-color-danger', 'trash'],
    [
      'warning',
      '--dw-color-warning-surface',
      '--dw-color-warning-text',
      'warning',
    ],
    [
      'success',
      '--dw-color-success-surface',
      '--dw-color-success-text',
      'check',
    ],
  ] as const)
    it(`uses reference ${variant} button/icon colors, dimensions and neutral cancellation`, () => {
      cy.visit('/forget-password');
      let result: boolean | undefined;
      for (const [direction, width] of [['rtl',320],['ltr',320],['rtl',1366],['ltr',1366]] as const) {
      cy.viewport(width, 800);
        cy.document().then((d) => {
          d.documentElement.dir = direction;
        });
        consumer75<{ notify: Confirmation751 }>('app-forgot-password').then(
          (c) => {
            void c.notify
              .confirm(
                variant === 'default'
                  ? 'DELETE حذف is only message text'
                  : 'Synthetic neutral message',
                'Synthetic title',
                {
                  variant,
                  entity:{name:'Selected synthetic entity',details:['selected@example.invalid','Selected role'],icon:'user'},
                  warning:'Only this selected entity is affected.',
                  confirmLabel: variant === 'danger' ? 'حذف تجريبي' : undefined,
                }
              )
              .then((v) => {
                result = v;
              });
          }
        );
        cy.get('.swal2-cancel').should('be.focused');
        cy.get('.swal2-title').click();
        cy.get('.dw-confirmation')
          .should('have.attr', 'dir', direction)
          .should((el) => {
            bounds75(el[0]);
            expect(getComputedStyle(el[0]).borderRadius).equal('10px');
            const w = el[0].ownerDocument.defaultView!;
            expect(
              w.getComputedStyle(el.find('.swal2-confirm')[0]).backgroundColor
            ).equal(color751(w, background));
            expect(w.getComputedStyle(el.find('.swal2-icon')[0]).color).equal(
              color751(w, ink)
            );
            expect(
              w.getComputedStyle(el.find('.swal2-cancel')[0]).backgroundColor
            ).equal(color751(w, '--dw-color-surface'));
            expect(w.getComputedStyle(el.find('.swal2-cancel')[0]).color).equal(
              color751(w, '--dw-color-text')
            );
            expect(
              el.find('.swal2-icon')[0].getBoundingClientRect().width
            ).equal(42);
            expect(
              el.find('.dw-confirmation__glyph')[0].getBoundingClientRect()
                .width
            ).equal(20);
            expect(
              w.getComputedStyle(el.find('.dw-confirmation__glyph')[0])
                .maskImage
            ).contain('/' + icon + '.svg');
          });
        cy.get('.dw-confirmation__header').should((header) => {
          const root=header[0], icon=root.querySelector<HTMLElement>('.swal2-icon')!, heading=root.querySelector<HTMLElement>('.dw-confirmation__heading')!, close=root.querySelector<HTMLElement>('.swal2-close')!;
          const title=heading.querySelector<HTMLElement>('.swal2-title')!, subtitle=heading.querySelector<HTMLElement>('.swal2-html-container')!;
          expect(getComputedStyle(heading).textAlign).equal('start');
          expect(subtitle.textContent).contain(variant==='default'?'DELETE حذف':'Synthetic neutral');
          expect(subtitle.getBoundingClientRect().top).at.least(title.getBoundingClientRect().bottom);
          expect(Math.abs(title.getBoundingClientRect()[direction==='rtl'?'right':'left']-subtitle.getBoundingClientRect()[direction==='rtl'?'right':'left'])).at.most(1);
          if(direction==='rtl'){expect(icon.getBoundingClientRect().left).greaterThan(heading.getBoundingClientRect().left);expect(close.getBoundingClientRect().right).lessThan(heading.getBoundingClientRect().right);}
          else {expect(icon.getBoundingClientRect().right).lessThan(heading.getBoundingClientRect().right);expect(close.getBoundingClientRect().left).greaterThan(heading.getBoundingClientRect().left);}
        });
        cy.get('.dw-confirmation__entity').should('contain.text','Selected synthetic entity').and('contain.text','selected@example.invalid').and('contain.text','Selected role');
        cy.get('.dw-confirmation__warning').should('contain.text','Only this selected entity is affected.');
        cy.get('.dw-confirmation__footer').should((footer)=>{
          const el=footer[0], cancel=el.querySelector<HTMLElement>('.swal2-cancel')!, confirm=el.querySelector<HTMLElement>('.swal2-confirm')!;
          expect(cancel.compareDocumentPosition(confirm)&Node.DOCUMENT_POSITION_FOLLOWING).not.equal(0);
          expect(getComputedStyle(el).justifyContent).oneOf(['flex-end','flow-end']);
          if(width>639){expect(Math.abs(confirm.getBoundingClientRect()[direction==='rtl'?'left':'right']-el.getBoundingClientRect()[direction==='rtl'?'left':'right'])).closeTo(20,1);}
          else {expect(getComputedStyle(el).flexDirection).equal('column');expect(Math.abs(cancel.getBoundingClientRect().width-confirm.getBoundingClientRect().width)).at.most(1);}
          expect(getComputedStyle(confirm).display).oneOf(['flex','inline-flex']);expect(confirm.getBoundingClientRect().height).equal(40);expect(Math.abs(cancel.getBoundingClientRect().height-confirm.getBoundingClientRect().height)).at.most(1);
          if(variant==='danger'){const glyph=confirm.querySelector<HTMLElement>('.dw-confirmation__glyph')!;expect(Math.abs((glyph.getBoundingClientRect().top+glyph.getBoundingClientRect().bottom-confirm.getBoundingClientRect().top-confirm.getBoundingClientRect().bottom)/2)).at.most(1);expect(getComputedStyle(confirm).color).equal(color751(el.ownerDocument.defaultView!,'--dw-color-danger'));expect(getComputedStyle(confirm).borderColor).equal(color751(el.ownerDocument.defaultView!,'--dw-color-danger'));expect(confirm.querySelector('.dw-confirmation__glyph')).not.equal(null);}
        });
        cy.screenshot(`dw752-${variant}-${direction}-${width}`,{capture:'viewport'});
        if (variant === 'danger')
          cy.get('.swal2-confirm').should('have.text', 'حذف تجريبي');
        cy.get('.swal2-cancel').focus().type(' ');
        cy.then(() => expect(result).equal(false));
        cy.get('.swal2-popup').should('not.exist');
      }
    });
  for (const [name, route] of [
    ['team', '/company/987654/dashboard/team'],
    ['members', '/company/987654/dashboard/control-panel'],
  ])
    it(`marks the actual ${name} delete caller danger and preserves cancel/confirm requests`, () => {
      let removals = 0;
      cy.intercept('DELETE', '**/api/companie/987654/team/987656', (req) => {
        removals++;
        req.reply({ statusCode: 204 });
      }).as('remove751');
      cy.visit(route, { onBeforeLoad: session75 });
      cy.contains('button', 'حذف').click();
      cy.get('.dw-confirmation').should('have.attr', 'data-variant', 'danger');
      cy.get('.swal2-confirm').should('have.text', 'حذف العضو');
      cy.get('.dw-confirmation__entity').should('contain.text',member75.fullName).and('contain.text',member75.email).and('contain.text','الموارد البشرية');
      cy.get('.dw-confirmation__warning').should('contain.text','إزالة عضوية').and('not.contain.text','نهائي');
      cy.get('.dw-confirmation__header .swal2-html-container').should('contain.text','هل تريد حذف هذا العضو');
      cy.get('.swal2-close').click();
      cy.get('.swal2-popup').should('not.exist');
      cy.then(()=>expect(removals).equal(0));
      cy.contains('button','حذف').should('be.focused').click();
      cy.get('.swal2-cancel').should('be.focused').click();
      cy.then(() => expect(removals).equal(0));
      cy.contains('button', 'حذف').should('be.focused').click();
      cy.get('.swal2-confirm').click();
      cy.wait('@remove751');
      cy.then(() => expect(removals).equal(1));
    });

  for (const [variant, buttonSelector, background, ink] of [
    ['danger', '.actionBtn--danger', '--dw-color-danger', '--dw-color-danger'],
    [
      'warning',
      '.actionBtn--warning',
      '--dw-color-warning-surface',
      '--dw-color-warning-text',
    ],
    [
      'success',
      '.actionBtn--success',
      '--dw-color-success-surface',
      '--dw-color-success-text',
    ],
  ] as const)
    it(`preserves explicit native ${variant} identity without a destructive red override on other variants`, () => {
      cy.intercept('POST', '**/api/admin/users/list', {
        items: [{ ...user75, isActive: variant !== 'success' }],
        totalCount: 1,
      });
      cy.visit('/admin/users', { onBeforeLoad: session75 });
      cy.get(buttonSelector).first().click();
      cy.get('dialog[open]').should('have.attr', 'data-tone', variant);
      cy.get('dialog[open] .dw-dialog__title').click();
      cy.get('dialog[open]').should((el) => {
        const w = el[0].ownerDocument.defaultView!,
          confirm = el.find(
            '.dw-dialog__footer button:not([data-dialog-cancel])'
          )[0];
        expect(w.getComputedStyle(confirm).backgroundColor).equal(
          color751(w, background)
        );
        expect(w.getComputedStyle(el.find('.dw-dialog__icon')[0]).color).equal(
          color751(w, ink)
        );
        expect(
          w.getComputedStyle(el.find('[data-dialog-cancel]')[0]).color
        ).equal(color751(w, '--dw-color-text'));
      });
      cy.get('dialog[open] [data-dialog-cancel]').click();
      cy.get('dialog[open]').should('not.exist');
    });

  it('keeps shared action hover, keyboard focus and native disabled/loading behavior',()=>{
    cy.visit('/company/987654/dashboard/jobs',{onBeforeLoad:session75});cy.viewport(1366,900);
    for(const action of ['details','edit','delete']) {
      const selector=`.dw-button--table[data-action="${action}"]`;
      cy.get(selector).first().focus().should('be.focused');
      cy.then(async()=>{
        await Cypress.automation('remote:debugger:protocol',{command:'DOM.enable'});
        await Cypress.automation('remote:debugger:protocol',{command:'CSS.enable'});
        const doc=await Cypress.automation('remote:debugger:protocol',{command:'DOM.getFlattenedDocument',params:{depth:-1,pierce:true}});
        const node=doc.nodes.find((n:{nodeName:string;attributes?:string[]})=>n.nodeName==='BUTTON' && n.attributes?.some((v,i)=>v==='data-action' && n.attributes![i+1]===action));
        expect(node,'rendered action node for Chrome pseudo-state').not.equal(undefined);
        await Cypress.automation('remote:debugger:protocol',{command:'CSS.forcePseudoState',params:{nodeId:node.nodeId,forcedPseudoClasses:['hover','focus-visible']}});
      });
      cy.get(selector).first().should(button=>{
        const w=button[0].ownerDocument.defaultView!,style=w.getComputedStyle(button[0]);
        expect(style.color).equal(color751(w,'--dw-color-on-primary'));
        expect(style.backgroundColor).equal(color751(w,action==='details'?'--dw-color-primary':action==='edit'?'--dw-color-success':'--dw-color-danger'));
        expect(style.outlineStyle).equal('solid');expect(parseFloat(style.outlineWidth)).at.least(2);
      });
      cy.then(async()=>{
        const doc=await Cypress.automation('remote:debugger:protocol',{command:'DOM.getFlattenedDocument',params:{depth:-1,pierce:true}});
        const node=doc.nodes.find((n:{nodeName:string;attributes?:string[]})=>n.nodeName==='BUTTON' && n.attributes?.some((v,i)=>v==='data-action' && n.attributes![i+1]===action));
        expect(node,'rendered action node for Chrome pseudo-state').not.equal(undefined);
        await Cypress.automation('remote:debugger:protocol',{command:'CSS.forcePseudoState',params:{nodeId:node.nodeId,forcedPseudoClasses:[]}});
      });
    }
    cy.get('.dw-button--table[data-action="delete"]').first().then(el=>{el[0].setAttribute('disabled','');el[0].setAttribute('aria-busy','true');});
    cy.get('.dw-button--table[data-action="delete"]').first().should('be.disabled').should(el=>{
      const style=getComputedStyle(el[0]),spinner=getComputedStyle(el[0],'::after');expect(style.cursor).equal('progress');expect(Number(style.opacity)).lessThan(1);expect(spinner.animationName).equal('dw-control-spin');
    });
  });

  after(() =>
    cy.writeFile(
      'C:/Users/aisha/OneDrive/Documents/ChatGPT/Dawwir Platform/dw751-stage/geometry-after.json',
      observations751
    )
  );
});
