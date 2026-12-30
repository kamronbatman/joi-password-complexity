# Joi Password Complexity

Creates a [joi](https://github.com/hapijs/joi) string schema that validates password complexity.

## Requirements

- joi 17 or 18, installed alongside this package
- A [supported Node.js version](https://nodejs.org/en/about/previous-releases) (currently 22 or newer), Bun, or a browser through a bundler

## Installation

```sh
npm install joi joi-password-complexity
# or
bun add joi joi-password-complexity
```

## Usage

```js
// ESM and TypeScript
import passwordComplexity from 'joi-password-complexity';

// CommonJS
const passwordComplexity = require('joi-password-complexity');
```

```js
passwordComplexity().validate('aPassword123!');
```

The result is a regular joi string schema, so it can be used inside other schemas:

```js
const schema = Joi.object({
  username: Joi.string().required(),
  password: passwordComplexity().required(),
});
```

## Options

```js
const options = {
  min: 10,
  max: 64,
  lowerCase: 1,
  upperCase: 1,
  numeric: 1,
  symbol: 1,
  requirementCount: 2,
};

passwordComplexity(options).validate('aPassword123!');
```

| Option | Meaning | No options passed | Omitted from your options |
| --- | --- | --- | --- |
| `min` | Minimum length | 8 | No minimum |
| `max` | Maximum length | 26 | No maximum |
| `lowerCase` | Minimum number of `a-z` | 1 | Not required |
| `upperCase` | Minimum number of `A-Z` | 1 | Not required |
| `numeric` | Minimum number of `0-9` | 1 | Not required |
| `symbol` | Minimum number of any other characters | 1 | Not required |
| `rules` | Your own requirements, see below | None | None |
| `requirementCount` | How many of the enabled requirements must be met | 4 | All of them |

The defaults apply only when no options are passed. They are not merged into the options you pass.

Anything outside `a-z`, `A-Z` and `0-9` counts as a symbol, including spaces and letters such as `é`.

## Custom rules

Use `rules` for other alphabets or your own requirements. They count toward `requirementCount` like the built-in ones.

```js
const schema = passwordComplexity({
  min: 12,
  numeric: 1,
  rules: [
    { name: 'cyrillic', pattern: /[а-я]/i, min: 2 },
    { name: 'currency', pattern: /[$€£]/, message: 'should contain a currency sign' },
  ],
});
```

| Field | Meaning |
| --- | --- |
| `name` | Required and unique. Failures have the type `passwordComplexity.<name>`. Built-in names (see below) are reserved. |
| `pattern` | Matches one occurrence of what is being counted, usually one character. |
| `min` | Minimum number of matches. Defaults to 1; 0 disables the rule. |
| `message` | Text shown after the label. Defaults to `should contain at least <min> <name> character(s)`. |

## Labels

Pass a label as the second argument to replace the field name in error messages:

```js
passwordComplexity(undefined, 'Password').validate('aB1!');
// Password should be at least 8 characters long
```

`label` and a rule's `message` are [joi message templates](https://joi.dev/api/#template-syntax), so `{` and `}` have special meaning in them.

## Error types

All failures are reported together in `error.details`.

| Type | Reported when |
| --- | --- |
| `passwordComplexity.tooShort` | Shorter than `min` |
| `passwordComplexity.tooLong` | Longer than `max` |
| `passwordComplexity.lowercase` | Too few lowercase letters |
| `passwordComplexity.uppercase` | Too few uppercase letters |
| `passwordComplexity.numeric` | Too few numbers |
| `passwordComplexity.symbol` | Too few symbols |
| `passwordComplexity.<name>` | A custom rule is not met |
| `passwordComplexity.requirementCount` | Fewer than `requirementCount` requirements are met |

Use joi's `.messages()` to override the text for any of them.

## Development

Requires [Bun](https://bun.com) 1.5.

```sh
bun install
bun run check # lint, type check, tests on joi 17 and 18, build, package tests
bun run release # check, then publish to npm
```

Don't run `bun publish` directly: `ignoreScripts` in `bunfig.toml` makes it skip the build.

## License

MIT
