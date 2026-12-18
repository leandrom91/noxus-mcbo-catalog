const DEFAULT_ADMIN_HOSTS = ["admin.noxusve.com", "admin-dev.noxusve.com"];
const DEFAULT_STOREFRONT_HOSTS = ["noxusve.com", "www.noxusve.com", "dev.noxusve.com"];

function parseHostList(envValue: string | undefined, defaults: string[]): Set<string> {
  const hosts = new Set(defaults);
  if (!envValue) return hosts;

  for (const item of envValue.split(",")) {
    const normalized = normalizeHostname(item);
    if (normalized) {
      hosts.add(normalized);
    }
  }
  return hosts;
}

export function normalizeHostname(rawHost: string | null | undefined): string {
  if (!rawHost) return "";
  const first = rawHost.split(",")[0]?.trim().toLowerCase() ?? "";
  return first.replace(/:\d+$/, "");
}

export function isAdminHost(rawHost: string | null | undefined): boolean {
  const hostname = normalizeHostname(rawHost);
  if (!hostname) return false;
  return parseHostList(process.env.ADMIN_HOSTS, DEFAULT_ADMIN_HOSTS).has(hostname);
}

export function isStorefrontHost(rawHost: string | null | undefined): boolean {
  const hostname = normalizeHostname(rawHost);
  if (!hostname) return false;
  return parseHostList(process.env.STOREFRONT_HOSTS, DEFAULT_STOREFRONT_HOSTS).has(hostname);
}

export function isNoIndexHost(rawHost: string | null | undefined): boolean {
  const hostname = normalizeHostname(rawHost);
  if (!hostname) return false;
  return (
    isAdminHost(hostname) ||
    hostname === "dev.noxusve.com" ||
    hostname.endsWith(".vercel.app")
  );
}

export function getStorefrontUrlForHost(rawHost: string | null | undefined): string {
  const hostname = normalizeHostname(rawHost);
  if (hostname === "admin.noxusve.com") {
    return "https://noxusve.com";
  }
  if (hostname === "admin-dev.noxusve.com") {
    return "https://dev.noxusve.com";
  }
  return "/";
}
