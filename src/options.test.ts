import { describe, expect, it } from 'bun:test';
import Joi from 'joi';
import passwordComplexity, { type ComplexityOptions, type ComplexityRule } from './index';

const codes = (schema: Joi.Schema, value: unknown): string[] =>
  schema.validate(value).error?.details.map((e) => e.type) ?? [];
const message = (schema: Joi.Schema, value: unknown): string | undefined => schema.validate(value).error?.message;

describe('length limits', () => {
  it.each<[string, ComplexityOptions, string, string[]]>([
    ['omitted min and max', { lowerCase: 1 }, 'abc', []],
    ['omitted max, too short', { min: 3 }, 'ab', ['passwordComplexity.tooShort']],
    ['omitted max, long value', { min: 3 }, 'a'.repeat(200), []],
    ['omitted min, too long', { max: 3 }, 'abcd', ['passwordComplexity.tooLong']],
    ['omitted min, short value', { max: 3 }, 'a', []],
    ['explicit zeroes', { min: 0, max: 0 }, 'abc', []],
    ['empty options', {}, 'abc', []],
  ])('should treat a missing limit as no limit: %s', (_name, options, value, expected) => {
    expect(codes(passwordComplexity(options), value)).toEqual(expected);
  });

  it.each<[string, string[]]>([
    ['abCD12#', ['passwordComplexity.tooShort']],
    ['abCD12#$', []],
    [`abCD12#$${'a'.repeat(18)}`, []],
    [`abCD12#$${'a'.repeat(19)}`, ['passwordComplexity.tooLong']],
  ])('should apply the default limits inclusively: %s', (value, expected) => {
    expect(codes(passwordComplexity(), value)).toEqual(expected);
  });
});

describe('custom rules', () => {
  const cyrillic: ComplexityRule = { name: 'cyrillic', pattern: /[а-я]/i };

  it('should enforce a custom rule', () => {
    const schema = passwordComplexity({ rules: [cyrillic] });

    expect(codes(schema, 'пароль')).toEqual([]);
    expect(codes(schema, 'abc')).toEqual(['passwordComplexity.cyrillic']);
    expect(message(schema, 'abc')).toBe('"value" should contain at least 1 cyrillic character');
  });

  it('should require the minimum number of matches', () => {
    const schema = passwordComplexity({ rules: [{ ...cyrillic, min: 2 }] });

    expect(codes(schema, 'яяabc')).toEqual([]);
    expect(message(schema, 'яabc')).toBe('"value" should contain at least 2 cyrillic characters');
  });

  it('should disable a rule whose minimum is 0', () => {
    expect(codes(passwordComplexity({ rules: [{ ...cyrillic, min: 0 }] }), 'abc')).toEqual([]);
  });

  it('should prefix a custom message with the label', () => {
    const rules = [{ ...cyrillic, message: 'needs Cyrillic' }];

    expect(message(passwordComplexity({ rules }), 'abc')).toBe('"value" needs Cyrillic');
    expect(message(passwordComplexity({ rules }, 'Password'), 'abc')).toBe('Password needs Cyrillic');
  });

  it('should count custom rules toward requirementCount', () => {
    const schema = passwordComplexity({ lowerCase: 1, numeric: 1, rules: [cyrillic], requirementCount: 2 });

    expect(codes(schema, 'abc1')).toEqual([]);
    expect(codes(schema, 'abc')).toEqual([
      'passwordComplexity.numeric',
      'passwordComplexity.cyrillic',
      'passwordComplexity.requirementCount',
    ]);
  });

  it.each([/[а-я]/g, /[а-я]/y])('should give stable results for the stateful pattern %s', (pattern) => {
    const schema = passwordComplexity({ rules: [{ name: 'cyrillic', pattern }] });

    for (let i = 0; i < 3; i += 1) expect(codes(schema, 'abя')).toEqual([]);
    expect(pattern.lastIndex).toBe(0);
  });

  it.each(['tooShort', 'tooLong', 'lowercase', 'uppercase', 'numeric', 'symbol', 'requirementCount'])(
    'should throw for the reserved rule name %s',
    (name) => {
      expect(() => passwordComplexity({ rules: [{ name, pattern: /x/ }] })).toThrow(
        `Duplicate or reserved rule name: "${name}"`,
      );
    },
  );

  it('should throw for duplicate rule names', () => {
    expect(() => passwordComplexity({ rules: [cyrillic, cyrillic] })).toThrow(
      'Duplicate or reserved rule name: "cyrillic"',
    );
  });

  it('should throw for an empty rule name', () => {
    expect(() => passwordComplexity({ rules: [{ name: '', pattern: /x/ }] })).toThrow('Rule name is required');
  });
});

describe('existing behaviour', () => {
  it('should pluralize messages', () => {
    const schema = passwordComplexity({ min: 1, max: 30, lowerCase: 2, upperCase: 2, numeric: 2, symbol: 2 });

    expect(schema.validate('é').error?.details.map((e) => e.message)).toEqual([
      '"value" should contain at least 2 lower-cased letters',
      '"value" should contain at least 2 upper-cased letters',
      '"value" should contain at least 2 numbers',
      '"value" should contain at least 2 symbols',
    ]);
  });

  it('should report how many requirements must be met', () => {
    const schema = passwordComplexity({
      min: 1,
      max: 30,
      lowerCase: 1,
      upperCase: 1,
      numeric: 1,
      symbol: 1,
      requirementCount: 2,
    });

    expect(codes(schema, 'aA')).toEqual([]);
    expect(codes(schema, 'aaa')).toContain('passwordComplexity.requirementCount');
    expect(message(schema, 'aaa')).toContain('"value" must meet at least 2 of the complexity requirements');
  });

  it('should leave missing and non-password values to joi', () => {
    expect(codes(passwordComplexity(), undefined)).toEqual([]);
    expect(codes(passwordComplexity().required(), undefined)).toEqual(['any.required']);
    expect(codes(passwordComplexity(), 12345678)).toEqual(['string.base']);
    expect(codes(passwordComplexity(), '')).toEqual(['string.empty']);
  });

  it('should work inside an object schema', () => {
    const schema = Joi.object({ password: passwordComplexity().required() });
    const details = schema.validate({ password: 'abCD12' }).error?.details;

    expect(details?.map((e) => e.path)).toEqual([['password'], ['password']]);
    expect(details?.[0]?.message).toBe('"password" should be at least 8 characters long');
    expect(codes(schema, { password: 'abCD12#$' })).toEqual([]);
  });

  it('should respect joi labels and message overrides', () => {
    const labelled = passwordComplexity().label('Password');
    const overridden = passwordComplexity().messages({ 'passwordComplexity.tooShort': 'short' });

    expect(message(labelled, 'abCD1#')).toBe('"Password" should be at least 8 characters long');
    expect(message(overridden, 'abCD1#')).toBe('short');
  });

  it.each(['É', ' '])('should count %j as a symbol', (symbol) => {
    expect(codes(passwordComplexity(), `abCD1234${symbol}`)).toEqual([]);
  });
});

describe('invalid numbers', () => {
  it.each(['min', 'max', 'lowerCase', 'upperCase', 'numeric', 'symbol', 'requirementCount'])(
    'should throw when %s is NaN instead of disabling the check',
    (option) => {
      expect(() => passwordComplexity({ [option]: NaN })).toThrow(`${option} must be a number`);
    },
  );

  it('should throw when the minimum of a custom rule is NaN', () => {
    expect(() => passwordComplexity({ rules: [{ name: 'cyrillic', pattern: /[а-я]/, min: NaN }] })).toThrow(
      'cyrillic must be a number',
    );
  });
});
