// Explicit reference comparison suite; normal frontend regressions need only Dawwir.
// Start the isolated source showcase with scripts/design/dw721-reference.cjs first.
const base = require('./cypress.dw6.config.cjs');
module.exports = { ...base, e2e: { ...base.e2e, specPattern: ['e2e/src/e2e/dw721-visual.cy.ts'] } };
