/// <reference types="node" />
import { parseSync, transformSync, traverse } from '@babel/core';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

jest.mock('@core/storage/mmkv', () => ({
  kvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
}));

const ROOT = resolve(__dirname, '../../..');

/** Compiles a file as Metro does for iOS, with the React Compiler. */
function compile(file: string): string {
  const result = transformSync(readFileSync(file, 'utf8'), {
    filename: file,
    babelrc: false,
    configFile: false,
    presets: ['babel-preset-expo'],
    caller: {
      name: 'metro',
      ...{ bundler: 'metro', platform: 'ios', isDev: true, supportsReactCompiler: true },
      supportsStaticESM: true,
    },
  });
  return result?.code ?? '';
}

interface Capture {
  name: string;
  /** Module of an imported name. */
  from?: string;
  isPlainFunction: boolean;
}

/** What each worklet of a compiled file takes to the UI thread, and calls there. */
function calledCaptures(code: string): Capture[] {
  const captures: Capture[] = [];
  const ast = parseSync(code, { babelrc: false, configFile: false, sourceType: 'module' });
  if (!ast) throw new Error('The compiled code does not parse');
  traverse(ast, {
    AssignmentExpression(path) {
      const { left, right } = path.node;
      if (left.type !== 'MemberExpression' || right.type !== 'ArrayExpression') return;
      if (left.property.type !== 'Identifier' || left.property.name !== '__closure') return;
      const factory = path.getFunctionParent();
      const body = factory?.toString() ?? '';
      for (const element of right.elements) {
        if (element?.type !== 'Identifier') continue;
        const { name } = element;
        // A function that only goes back to the JS thread may be a plain function.
        const uses = body.replaceAll(new RegExp(`scheduleOnRN\\(\\s*${name}\\b`, 'g'), '');
        const isCalled = new RegExp(`(?<![.\\w])${name}\\(|\\w\\(\\s*${name}\\s*[,)]`).test(uses);
        if (!isCalled) continue;
        const binding = factory?.scope.parent.getBinding(name)?.path;
        const imported = binding?.parentPath?.isImportDeclaration()
          ? binding.parentPath.node.source.value
          : undefined;
        const value = binding?.isVariableDeclarator() ? binding.node.init : binding?.node;
        captures.push({
          name,
          from: imported,
          isPlainFunction: /Function(Declaration|Expression)$/.test(value?.type ?? ''),
        });
      }
    },
  });
  return captures;
}

const files = readdirSync(resolve(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.tsx?$/.test(file) && !file.includes('__'))
  .map((file) => resolve(ROOT, 'src', file));

/**
 * The UI thread can run worklets only. All other tests run on one thread, so they do not see a plain
 * function there. The React Compiler also makes them: it moves an inner function that captures
 * nothing out of a component, as `_temp`. Put such a loop in a worklet outside the component.
 */
describe('worklets', () => {
  it('call no plain function on the UI thread', () => {
    let worklets = 0;
    const problems: string[] = [];
    for (const file of files) {
      const code = compile(file);
      worklets += code.split('.__closure=').length - 1;
      for (const { name, from, isPlainFunction } of calledCaptures(code)) {
        const isPlain =
          from && /^(@core|@features|@shared|\.)/.test(from)
            ? isPlainExport(from.startsWith('.') ? resolve(dirname(file), from) : from, name)
            : isPlainFunction;
        if (isPlain) problems.push(`${file.slice(ROOT.length + 1)}: ${name}`);
      }
    }
    expect(worklets).toBeGreaterThan(20);
    expect(problems).toEqual([]);
  }, 60_000);
});

function isPlainExport(module: string, name: string): boolean {
  const value = jest.requireActual<Record<string, unknown>>(module)[name];
  return typeof value === 'function' && !('__workletHash' in value);
}
