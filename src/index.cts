const { default: passwordComplexity } = require('./index') as typeof import('./index');

// `require()` returns the function itself; `.default` keeps transpiled ESM imports working.
export = Object.assign(passwordComplexity, { default: passwordComplexity });
