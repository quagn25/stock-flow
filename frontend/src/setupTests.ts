import '@testing-library/jest-dom';
import { vi } from 'vitest';
import { server } from './mocks/server';
import { api } from './store/api';
import { store } from './store/index';

// Mock matchMedia for Ant Design
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // Deprecated
    removeListener: vi.fn(), // Deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock ResizeObserver for Ant Design Table
class ResizeObserverMock {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}
window.ResizeObserver = ResizeObserverMock;
global.ResizeObserver = ResizeObserverMock;

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  store.dispatch(api.util.resetApiState());
});
afterAll(() => server.close());
