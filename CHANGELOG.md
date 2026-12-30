# CHANGELOG

## v6.0.0
- [X] Adds support for joi v18. Joi v17 still works.
- [X] [#21] Adds custom requirements through the `rules` option.
- [X] Fixes every password being rejected when options were passed without `min` or `max`. A missing limit now means no limit.
- [X] Adds separate type definitions for `require()` and `import`.
- [X] Replaces yarn, rollup, babel, jest and eslint with bun.

### BREAKING CHANGES
- Passing options without `min` or `max` no longer rejects every password. Set both if you need both limits.
- Options that are `NaN` now throw when the schema is created.
- Only the package root can be imported. Deep imports such as `joi-password-complexity/lib/index.es.js` no longer resolve.
- Only Node.js versions that are still maintained are supported, currently 22 and newer.
- The joi peer dependency is now `^17.0.0 || ^18.0.0` instead of `>= 17`.
- TypeScript users who load the package with `require()` need TypeScript 5.3 or newer, and `import x = require('joi-password-complexity')` is now the function itself.

## 5.1.0
- [X] Fixes bad commonjs/esm import
- [X] Updates dependencies
- [X] Adds this CHANGELOG.md file

## v5.0.2
- [X] Fixes missing js file
- [X] Fixes import syntax in js file
- [X] Removes node 14 requirement

## v5.0.0
### BREAKING CHANGE
- [X] Removes support for @hapi/joi.
  - This means only [@sideway/joi](https://github.com/sideway/joi) is supported.

## v4.2.1
- [X] Adds Typescript Definitions

## v4.2.0
- [X] Adds support for [@sideway/joi](https://github.com/sideway/joi) in addition to @hapi/joi
 
Note: As joi changes over time, this module will exclusively track sideway/joi.

### Peer Dependency
Peer dependency on @hapi/joi has been removed. You will receive a runtime error instead if joi is not peer-installed.
In the future when we exclusively track sideway/joi, the peer dependency will be restored.

## v4.0.0
- [X] [#14] Added support for Joi v16 and v17 and more descriptive error messages.

### BREAKING CHANGES
- Starting with v4 only Joi v16 and higher will be supported.
- Joi is now a peer dependency which should stop any mix version errors.
- Minimum Nodejs version was changed to v10 or higher.
