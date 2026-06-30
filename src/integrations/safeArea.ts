import { SafeAreaInsets } from '@apps-in-toss/web-framework';
import { APP_TARGET } from '../config/appTarget';

export type SafeAreaInsetValues = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export const DEFAULT_SAFE_AREA_INSETS: SafeAreaInsetValues = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

function sanitizeInset(value: unknown) {
  return Number.isFinite(value) ? Math.max(0, Number(value)) : 0;
}

function sanitizeInsets(value: Partial<SafeAreaInsetValues> | null | undefined): SafeAreaInsetValues {
  return {
    top: sanitizeInset(value?.top),
    right: sanitizeInset(value?.right),
    bottom: sanitizeInset(value?.bottom),
    left: sanitizeInset(value?.left),
  };
}

export function readSafeAreaInsets() {
  if (APP_TARGET !== 'apps-in-toss') {
    return DEFAULT_SAFE_AREA_INSETS;
  }

  try {
    return sanitizeInsets(SafeAreaInsets.get());
  } catch {
    return DEFAULT_SAFE_AREA_INSETS;
  }
}

export function subscribeSafeAreaInsets(onChange: (insets: SafeAreaInsetValues) => void) {
  if (APP_TARGET !== 'apps-in-toss') {
    return () => undefined;
  }

  try {
    return SafeAreaInsets.subscribe({
      onEvent: (insets) => onChange(sanitizeInsets(insets)),
    });
  } catch {
    return () => undefined;
  }
}
