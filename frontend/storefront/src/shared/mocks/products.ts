import type { Product } from "@eshop/shared/contracts";

const getMockPhotoUrl = (fileName: string): string =>
  new URL(`/mocks/products/${fileName}`, window.location.origin).href;

export const mockProducts: Product[] = [
  {
    id: "0b0f3a5e-6a0b-4f0c-9d5e-1f2a3b4c5d01",
    name: "Mechanical keyboard",
    imageUrl: getMockPhotoUrl("keyboard.jpg"),
    price: 349900,
    available: 12,
    category: "peripherals",
    createdAt: "2026-12-30T12:00:00.000Z",
  },
  {
    id: "0b0f3a5e-6a0b-4f0c-9d5e-1f2a3b4c5d02",
    name: "Wireless mouse",
    imageUrl: getMockPhotoUrl("mouse.jpg"),
    price: 129900,
    available: 3,
    category: "peripherals",
    createdAt: "2026-12-30T12:00:00.000Z",
  },
  {
    id: "0b0f3a5e-6a0b-4f0c-9d5e-1f2a3b4c5d03",
    name: "USB-C hub",
    imageUrl: getMockPhotoUrl("usb-hub.jpg"),
    price: 89950,
    available: 1,
    category: "peripherals",
    createdAt: "2026-12-30T12:00:00.000Z",
  },
  {
    id: "0b0f3a5e-6a0b-4f0c-9d5e-1f2a3b4c5d04",
    name: "Laptop stand",
    imageUrl: getMockPhotoUrl("laptop-stand.jpg"),
    price: 74900,
    available: 0,
    category: "home",
    createdAt: "2026-12-30T12:00:00.000Z",
  },
];
