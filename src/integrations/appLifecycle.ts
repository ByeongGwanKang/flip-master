import { createAsyncBridge } from '@apps-in-toss/bridge-core';
import { graniteEvent } from '@apps-in-toss/web-framework';
import { APP_TARGET } from '../config/appTarget';

type GraniteEventName = 'backEvent' | 'homeEvent';

const closeView = createAsyncBridge<[], void>('closeView');
const setIosSwipeGestureEnabled = createAsyncBridge<[{ isEnabled: boolean }], void>('setIosSwipeGestureEnabled');

function hasNativeBridge() {
  return APP_TARGET === 'apps-in-toss' && typeof window.ReactNativeWebView?.postMessage === 'function';
}

export async function closeAppView() {
  if (!hasNativeBridge()) {
    return false;
  }

  try {
    await closeView();
    return true;
  } catch (error) {
    console.warn('[Apps in Toss lifecycle] closeView failed:', error);
    return false;
  }
}

export async function disableNativeBackGestures() {
  if (!hasNativeBridge()) {
    return false;
  }

  try {
    await setIosSwipeGestureEnabled({ isEnabled: false });
    return true;
  } catch (error) {
    console.warn('[Apps in Toss lifecycle] setIosSwipeGestureEnabled failed:', error);
    return false;
  }
}

export function subscribeNativeExitIntent(onExitIntent: () => void) {
  if (APP_TARGET !== 'apps-in-toss') {
    return () => undefined;
  }

  const cleanups: Array<() => void> = [];
  const eventNames: GraniteEventName[] = ['backEvent', 'homeEvent'];

  eventNames.forEach((eventName) => {
    try {
      cleanups.push(
        graniteEvent.addEventListener(eventName, {
          onEvent: onExitIntent,
          onError: (error) => {
            console.warn(`[Apps in Toss lifecycle] ${eventName} failed:`, error);
          },
        }),
      );
    } catch {
      // Local browsers and older Toss clients may not expose this event bridge.
    }
  });

  return () => {
    cleanups.forEach((cleanup) => cleanup());
  };
}
