import { isIP } from "node:net";
import { lookup } from "node:dns/promises";

export function publicUrl(raw: string) {
  const url = new URL(raw);
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    url.hash ||
    isIP(host.replace(/^\[|\]$/g, "")) ||
    !host.includes(".") ||
    /\.(local|internal|localhost|test|invalid|example|onion|home|lan)$/.test(
      host,
    )
  )
    throw new Error("URL pública inválida");
  return url;
}
export function publicAddress(address: string) {
  if (isIP(address) === 6)
    return (
      /^[23]/i.test(address) && !/^2001:(db8|0|2|10|20):|^2002:/i.test(address)
    );
  if (isIP(address) !== 4) return false;
  const [a, b, c] = address.split(".").map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 &&
      (b === 168 ||
        (b === 0 && (c === 0 || c === 2)) ||
        (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}
export async function assertPublicDomain(url: URL) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const addresses = await Promise.race([
      lookup(url.hostname, { all: true }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("DNS expirou")), 2500);
      }),
    ]);
    if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
      throw new Error("Domínio privado");
  } finally {
    clearTimeout(timer);
  }
}
