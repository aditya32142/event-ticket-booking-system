/**
 * Extracts a Prisma client error code (e.g. P2002, P2003, P2025) if present.
 */
export function getPrismaErrorCode(err: unknown): string | null {
  if (typeof err !== 'object' || err === null || !('code' in err)) {
    return null;
  }
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' && code.startsWith('P') ? code : null;
}
