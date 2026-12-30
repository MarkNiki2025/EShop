const DEFAULT_PATH = "/";
const LOCAL_ORIGIN = "http://storefront.local";

export function getReturnPath(next: string | string[] | undefined): string {
  if (typeof next !== "string" || !URL.canParse(next, LOCAL_ORIGIN)) {
    return DEFAULT_PATH;
  }

  const { origin, pathname, search } = new URL(next, LOCAL_ORIGIN);
  return origin === LOCAL_ORIGIN ? `${pathname}${search}` : DEFAULT_PATH;
}
