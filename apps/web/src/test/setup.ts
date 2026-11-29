import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

vi.mock("next/font/google", () => ({
  Poppins: () => ({
    variable: "--font-poppins",
    className: "font-poppins",
    style: { fontFamily: "Poppins" },
  }),
  Playfair_Display: () => ({
    variable: "--font-playfair",
    className: "font-playfair",
    style: { fontFamily: "Playfair Display" },
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/products/chanderi-silk-kurti-set-organza-dupatta",
  useSearchParams: () => new URLSearchParams(),
}));
