import passwordComplexity from 'joi-password-complexity';

globalThis.passes = passwordComplexity().validate('aPassword123!').error === undefined;
globalThis.failures = passwordComplexity().validate('a').error.details.length;
