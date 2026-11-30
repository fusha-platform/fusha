/** The two API surfaces (ADR-0006). An access token is valid on exactly one of them (D-A4). */
export type SurfaceAudience = 'customer' | 'management';

/** The authenticated caller, resolved by the server. Claims are hints; nothing here grants authority. */
export interface AuthenticatedPrincipal {
  userId: string;
  sessionId: string;
  audience: SurfaceAudience;
  authzVersion: number;
  amr: string[];
  authTime: Date;
}

/**
 * Verifies a Bearer access token for one surface audience. Implemented by the identity module, so
 * the shared guard never depends on a business module. Returns undefined when the token is not
 * acceptable for any reason.
 */
export interface AccessTokenVerifier {
  verify(token: string, audience: SurfaceAudience): Promise<AuthenticatedPrincipal | undefined>;
}

export const ACCESS_TOKEN_VERIFIER = Symbol('ACCESS_TOKEN_VERIFIER');

const SURFACE_PATH = /^\/api\/v\d+\/(customer|management)(\/|$)/;

/** The surface a request path belongs to. Paths outside both surfaces have none, so no token works there. */
export function surfaceOfPath(path: string): SurfaceAudience | undefined {
  return SURFACE_PATH.exec(path)?.[1] as SurfaceAudience | undefined;
}
