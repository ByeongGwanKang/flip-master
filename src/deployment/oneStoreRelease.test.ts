import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');

function readWorkspaceFile(path: string) {
  return readFileSync(resolve(root, path), 'utf8');
}

describe('ONE store release configuration', () => {
  it('builds Android assets with the ONE store target', () => {
    const packageJson = JSON.parse(readWorkspaceFile('package.json')) as {
      scripts?: Record<string, string>;
    };

    expect(packageJson.scripts).toMatchObject({
      'build:onestore': 'tsc && vite build --mode onestore',
      'android:sync': 'npm run build:onestore && cap sync android',
    });
  });

  it('declares the ONE store app target in Vite env files', () => {
    expect(readWorkspaceFile('.env.onestore')).toContain('VITE_APP_TARGET=onestore');
  });
});
