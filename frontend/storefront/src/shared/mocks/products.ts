import type { Product } from "@eshop/shared/contracts";

export const mockProducts: Product[] = [
  {
    id: "0b0f3a5e-6a0b-4f0c-9d5e-1f2a3b4c5d01",
    name: "Mechanical keyboard",
    imageUrl: "/mocks/products/keyboard.jpg",
    price: 349900,
    available: 12,
  },
  {
    id: "0b0f3a5e-6a0b-4f0c-9d5e-1f2a3b4c5d02",
    name: "Wireless mouse",
    imageUrl: "/mocks/products/mouse.jpg",
    price: 129900,
    available: 3,
  },
  {
    id: "0b0f3a5e-6a0b-4f0c-9d5e-1f2a3b4c5d03",
    name: "USB-C hub",
    imageUrl: "/mocks/products/usb-hub.jpg",
    price: 89950,
    available: 1,
  },
  {
    id: "0b0f3a5e-6a0b-4f0c-9d5e-1f2a3b4c5d04",
    name: "Laptop stand",
    imageUrl: "/mocks/products/laptop-stand.jpg",
    price: 74900,
    available: 0,
  },
];
