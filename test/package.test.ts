import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

// Exercises the built package by name, through its `exports` map. Run `bun run build` first.
const root = `${import.meta.dir}/..`;

const run = (...cmd: string[]): string => {
  const { exitCode, stdout, stderr } = Bun.spawnSync(cmd, { cwd: root });
  if (exitCode !== 0) throw new Error(stderr.toString());
  return stdout.toString();
};

const check = 'console.log(typeof pc, pc().validate("aPassword123!").error, pc().validate("a").error.details.length)';

describe('built package', () => {
  it('should return the function from require() in node', () => {
    const script = `const pc = require('joi-password-complexity'); ${check}; console.log(pc.default === pc)`;

    expect(run('node', '-e', script)).toBe('function undefined 4\ntrue\n');
  });

  it('should be the default export for import in node', () => {
    const script = `import pc from 'joi-password-complexity'; ${check}`;

    expect(run('node', '--input-type=module', '-e', script)).toBe('function undefined 4\n');
  });

  it('should bundle and run for browsers', async () => {
    const { outputs } = await Bun.build({
      entrypoints: [`${import.meta.dir}/consumers/browser.js`],
      target: 'browser',
      format: 'iife',
    });
    const context = createContext({ URL, TextEncoder, TextDecoder });
    context.self = context;

    runInContext(await outputs[0]!.text(), context);

    expect(runInContext('[passes, failures]', context)).toEqual([true, 4]);
  });

  it.each(['lib/index.js', 'lib/index.cjs'])('should leave joi external in %s', (file) => {
    const code = readFileSync(`${root}/${file}`, 'utf8');

    expect(code).toMatch(/(from |require\()"joi"/);
    expect(code.length).toBeLessThan(10_000);
  });

  it('should publish only the build output and docs', () => {
    const listing = run('bun', 'pm', 'pack', '--dry-run', '--ignore-scripts');
    const files = [...listing.matchAll(/^packed \S+ (.+)$/gm)].map((match) => match[1]!.trim()).sort();

    expect(files).toEqual([
      'CHANGELOG.md',
      'README.md',
      'lib/index.cjs',
      'lib/index.d.cts',
      'lib/index.d.ts',
      'lib/index.js',
      'package.json',
    ]);
  });
});
