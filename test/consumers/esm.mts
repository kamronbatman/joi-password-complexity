import Joi from 'joi';
import passwordComplexity, { type ComplexityOptions, type ComplexityRule } from 'joi-password-complexity';

const rule: ComplexityRule = { name: 'cyrillic', pattern: /[а-я]/i };
const options: ComplexityOptions = { min: 10, rules: [rule] };

export const schema: Joi.ObjectSchema = Joi.object({ password: passwordComplexity(options, 'Password').required() });
