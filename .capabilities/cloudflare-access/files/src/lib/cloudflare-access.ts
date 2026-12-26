import { createRemoteJWKSet, jwtVerify } from "jose";

export interface AccessIdentity {
  readonly issuer: string;
  readonly subject: string;
}

export type AccessVerifier = (request: Request) => Promise<AccessIdentity | null>;

const teamIssuer = /^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.cloudflareaccess\.com$/;

// Reuse a verifier for one trusted deployment configuration. Only public signing keys are cached.
export function createAccessVerifier(config: { ACCESS_ISSUER: string; ACCESS_AUD: string }): AccessVerifier {
  const { ACCESS_ISSUER: issuer, ACCESS_AUD: audience } = config;
  if (typeof issuer !== "string" || !teamIssuer.test(issuer) || typeof audience !== "string" || !audience || audience.trim() !== audience) {
    return async () => null;
  }

  const keys = createRemoteJWKSet(new URL("/cdn-cgi/access/certs", issuer), { timeoutDuration: 3000 });
  return async (request) => {
    const assertion = request.headers.get("Cf-Access-Jwt-Assertion");
    if (!assertion) return null;
    try {
      const { payload } = await jwtVerify(assertion, keys, {
        issuer,
        audience,
        algorithms: ["RS256"],
        requiredClaims: ["exp", "sub"],
      });
      const { sub, aud } = payload;
      if (payload.type !== "app" || typeof sub !== "string" || !sub.trim()) return null;
      if (aud !== audience && !(Array.isArray(aud) && aud.length === 1 && aud[0] === audience)) return null;
      return { issuer, subject: sub };
    } catch {
      // Invalid assertions and unavailable keys must never grant access or leak tokens.
      return null;
    }
  };
}
