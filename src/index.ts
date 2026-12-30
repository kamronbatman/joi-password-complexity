import Joi, { type CustomHelpers, type ErrorReport, type Extension } from 'joi';

export interface JoiPasswordComplexity extends Joi.StringSchema {
  passwordComplexity(): this;
}

/** A character requirement, checked alongside the built-in ones. */
export interface ComplexityRule {
  /** Unique name. Failures are reported as `passwordComplexity.<name>`. */
  name: string;
  /** Matches one occurrence of what is being counted, usually a single character. */
  pattern: RegExp;
  /** Minimum number of matches. Defaults to 1; 0 disables the rule. */
  min?: number;
  /** Error text that follows the label. Treated as a joi message template. */
  message?: string;
}

export interface ComplexityOptions {
  /** Minimum length. Omitted or 0 means no minimum. */
  min?: number;
  /** Maximum length. Omitted or 0 means no maximum. */
  max?: number;
  lowerCase?: number;
  upperCase?: number;
  numeric?: number;
  symbol?: number;
  /** How many of the enabled requirements must be met. Omitted or 0 means all of them. */
  requirementCount?: number;
  /** Additional requirements. These count toward `requirementCount`. */
  rules?: readonly ComplexityRule[];
}

const defaultOptions: ComplexityOptions = {
  min: 8,
  max: 26,
  lowerCase: 1,
  upperCase: 1,
  numeric: 1,
  symbol: 1,
  requirementCount: 4,
};

const TYPE = 'passwordComplexity';
const reservedNames = ['tooShort', 'tooLong', 'requirementCount'];

const pluralize = (word: string, count: number): string => (count === 1 ? word : `${word}s`);

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(value, max));

// `match` counts every occurrence only with the global flag, and sticky would stop at the first gap.
const toCountingPattern = ({ source, flags }: RegExp): RegExp => new RegExp(source, `${flags.replace(/[gy]/g, '')}g`);

// Comparisons with NaN are always false, which would silently disable a check.
const assertNumbers = (values: Record<string, number>): void => {
  for (const [name, value] of Object.entries(values)) {
    if (Number.isNaN(value)) throw new Error(`${name} must be a number`);
  }
};

const assertRules = (rules: readonly ComplexityRule[]): void => {
  const seen = new Set(reservedNames);

  for (const { name, min = 1 } of rules) {
    if (!name) throw new Error('Rule name is required');
    if (seen.has(name)) throw new Error(`Duplicate or reserved rule name: "${name}"`);
    seen.add(name);
    assertNumbers({ [name]: min });
  }
};

export default function passwordComplexity(
  {
    min = 0,
    max = 0,
    lowerCase = 0,
    upperCase = 0,
    numeric = 0,
    symbol = 0,
    requirementCount = 0,
    rules: customRules = [],
  }: ComplexityOptions = defaultOptions,
  label = '{{#label}}',
): JoiPasswordComplexity {
  assertNumbers({ min, max, lowerCase, upperCase, numeric, symbol, requirementCount });

  const allRules: ComplexityRule[] = [
    {
      name: 'lowercase',
      pattern: /[a-z]/,
      min: lowerCase,
      message: `should contain at least ${lowerCase} lower-cased ${pluralize('letter', lowerCase)}`,
    },
    {
      name: 'uppercase',
      pattern: /[A-Z]/,
      min: upperCase,
      message: `should contain at least ${upperCase} upper-cased ${pluralize('letter', upperCase)}`,
    },
    {
      name: 'numeric',
      pattern: /[0-9]/,
      min: numeric,
      message: `should contain at least ${numeric} ${pluralize('number', numeric)}`,
    },
    {
      name: 'symbol',
      pattern: /[^a-zA-Z0-9]/,
      min: symbol,
      message: `should contain at least ${symbol} ${pluralize('symbol', symbol)}`,
    },
    ...customRules,
  ];

  assertRules(allRules);

  const rules = allRules
    .map(({ name, pattern, min: count = 1, message }) => ({
      code: `${TYPE}.${name}`,
      pattern: toCountingPattern(pattern),
      min: count,
      message: message ?? `should contain at least ${count} ${name} ${pluralize('character', count)}`,
    }))
    .filter((rule) => rule.min > 0);

  const requirement = clamp(requirementCount || rules.length, 1, rules.length);

  const extension: Extension = {
    type: TYPE,
    base: Joi.string(),
    messages: {
      [`${TYPE}.tooShort`]: `${label} should be at least ${min} ${pluralize('character', min)} long`,
      [`${TYPE}.tooLong`]: `${label} should not be longer than ${max} ${pluralize('character', max)}`,
      [`${TYPE}.requirementCount`]: `${label} must meet at least ${requirementCount} of the complexity requirements`,
      ...Object.fromEntries(rules.map(({ code, message }) => [code, `${label} ${message}`])),
    },
    validate: (value: unknown, helpers: CustomHelpers) => {
      if (typeof value !== 'string') return { value };

      const errors: ErrorReport[] = [];

      if (min > 0 && value.length < min) errors.push(helpers.error(`${TYPE}.tooShort`, { value }));
      if (max > 0 && value.length > max) errors.push(helpers.error(`${TYPE}.tooLong`, { value }));

      const unmet = rules.filter((rule) => (value.match(rule.pattern)?.length ?? 0) < rule.min);

      if (rules.length - unmet.length < requirement) {
        errors.push(...unmet.map(({ code }) => helpers.error(code, { value })));
        if (requirement < rules.length) errors.push(helpers.error(`${TYPE}.requirementCount`, { value }));
      }

      return errors.length ? { value, errors } : { value };
    },
  };

  return (Joi.extend(extension) as { passwordComplexity(): JoiPasswordComplexity }).passwordComplexity();
}
