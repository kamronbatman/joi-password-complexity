// Types for `require()`. Bun emits `index.d.ts` for ESM only, so keep this in step with `src/index.ts`.
import type * as esm from './index.js' with { 'resolution-mode': 'import' };

declare function passwordComplexity(
  options?: passwordComplexity.ComplexityOptions,
  label?: string,
): passwordComplexity.JoiPasswordComplexity;

declare namespace passwordComplexity {
  export type ComplexityOptions = esm.ComplexityOptions;
  export type ComplexityRule = esm.ComplexityRule;
  export type JoiPasswordComplexity = esm.JoiPasswordComplexity;
  export { passwordComplexity as default };
}

export = passwordComplexity;
