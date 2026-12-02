import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { afterEach, vi } from 'vitest';

const geolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  if (geolocation) Object.defineProperty(navigator, 'geolocation', geolocation);
  else Reflect.deleteProperty(navigator, 'geolocation');
});
