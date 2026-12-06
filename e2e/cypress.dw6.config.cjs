const { defineConfig } = require('cypress');

// Separate from the existing Nx preset: this suite uses an already-running isolated frontend.
module.exports = defineConfig({
  video: false,
  screenshotOnRunFailure: false,
  defaultCommandTimeout: 6000,
  e2e: {
    baseUrl: 'http://127.0.0.1:4306',
    supportFile: false,
    specPattern: ['e2e/src/e2e/dw6-compatibility.cy.ts', 'e2e/src/e2e/dw67-quality.cy.ts', 'e2e/src/e2e/app.cy.ts', 'e2e/src/e2e/dw610-notifications.cy.ts', 'e2e/src/e2e/dw71-design-system.cy.ts', 'e2e/src/e2e/dw72-dropdown.cy.ts', 'e2e/src/e2e/dw721-consumers.cy.ts', 'e2e/src/e2e/dw722-sizing.cy.ts', 'e2e/src/e2e/dw73-icons.cy.ts', 'e2e/src/e2e/dw731-icon-consistency.cy.ts', 'e2e/src/e2e/dw74-feedback.cy.ts', 'e2e/src/e2e/dw75-collections.cy.ts', 'e2e/src/e2e/dw751-visual-corrections.cy.ts', 'e2e/src/e2e/dw761-header.cy.ts'],
  },
});
