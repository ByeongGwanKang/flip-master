import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');

function readWorkspaceFile(path: string) {
  return readFileSync(resolve(root, path), 'utf8');
}

function readWorkspaceBytes(path: string) {
  return readFileSync(resolve(root, path));
}

function readPngDimensions(path: string) {
  const bytes = readWorkspaceBytes(path);
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20),
  };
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

  it('increments the Android package version for the icon update release', () => {
    const buildGradle = readWorkspaceFile('android/app/build.gradle');

    expect(buildGradle).toContain('versionCode 2');
    expect(buildGradle).toContain('versionName "1.0.1"');
  });

  it('packages custom launcher icons for every Android density', () => {
    expect(existsSync(resolve(root, 'src/assets/icon/icon.png'))).toBe(true);

    const legacyIconSizes = {
      mdpi: 48,
      hdpi: 72,
      xhdpi: 96,
      xxhdpi: 144,
      xxxhdpi: 192,
    };
    const adaptiveForegroundSizes = {
      mdpi: 108,
      hdpi: 162,
      xhdpi: 216,
      xxhdpi: 324,
      xxxhdpi: 432,
    };

    for (const [density, size] of Object.entries(legacyIconSizes)) {
      expect(readPngDimensions(`android/app/src/main/res/mipmap-${density}/ic_launcher.png`)).toEqual({
        width: size,
        height: size,
      });
      expect(readPngDimensions(`android/app/src/main/res/mipmap-${density}/ic_launcher_round.png`)).toEqual({
        width: size,
        height: size,
      });
    }

    for (const [density, size] of Object.entries(adaptiveForegroundSizes)) {
      expect(readPngDimensions(`android/app/src/main/res/mipmap-${density}/ic_launcher_foreground.png`)).toEqual({
        width: size,
        height: size,
      });
    }
  });
});
