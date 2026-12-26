import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import type { JWTPayload } from 'jose';

const KEY_ID = 'test-key';

export interface TokenOptions {
  issuer: string;
  audience: string;
  expiresAt?: string | number;
}

/** Signs tokens like Keycloak does, so tests do not need it running. */
export async function createTokenIssuer(defaults: TokenOptions) {
  const trusted = await generateKeyPair('RS256');
  const untrusted = await generateKeyPair('RS256');
  const publicKey = { ...(await exportJWK(trusted.publicKey)), kid: KEY_ID };

  function sign(
    key: typeof trusted.privateKey,
    claims: JWTPayload,
    options: Partial<TokenOptions>,
  ) {
    const { issuer, audience, expiresAt = '5m' } = { ...defaults, ...options };
    return new SignJWT(claims)
      .setProtectedHeader({ alg: 'RS256', kid: KEY_ID })
      .setIssuedAt()
      .setIssuer(issuer)
      .setAudience(audience)
      .setExpirationTime(expiresAt)
      .sign(key);
  }

  return {
    keys: createLocalJWKSet({ keys: [publicKey] }),
    issue: (claims: JWTPayload, options: Partial<TokenOptions> = {}) =>
      sign(trusted.privateKey, claims, options),
    forge: (claims: JWTPayload) => sign(untrusted.privateKey, claims, {}),
  };
}
