import { useRef } from "react";

type SavedKey = { request: string; key: string };

type RequestKey = {
  getKey: (request: unknown) => string;
  forgetKey: () => void;
};

export function useRequestKey(): RequestKey {
  const savedRef = useRef<SavedKey | null>(null);

  return {
    getKey: (value) => {
      const request = JSON.stringify(value);
      if (savedRef.current?.request !== request) {
        savedRef.current = { request, key: crypto.randomUUID() };
      }
      return savedRef.current.key;
    },
    forgetKey: () => {
      savedRef.current = null;
    },
  };
}
