import Joi = require('joi');
import passwordComplexity = require('joi-password-complexity');

const rule: passwordComplexity.ComplexityRule = { name: 'cyrillic', pattern: /[а-я]/i };
const options: passwordComplexity.ComplexityOptions = { min: 10, rules: [rule] };

export const schema: Joi.ObjectSchema = Joi.object({ password: passwordComplexity(options, 'Password').required() });
export const viaDefault: passwordComplexity.JoiPasswordComplexity = passwordComplexity.default();
