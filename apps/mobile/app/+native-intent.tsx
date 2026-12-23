import { parseRoomCodeFromUrl } from '@qvizora/shared';

/**
 * Expo Router native deep-link normalizer.
 * Converts incoming Universal Links / App Links / custom scheme URLs:
 *   qvizora://room/AB12CD
 *   https://<host>/room/AB12CD
 *   https://<host>/?room=AB12CD
 * directly into the native `/room/AB12CD` route.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  const code = parseRoomCodeFromUrl(path);
  if (code) {
    return `/room/${code}`;
  }
  return path;
}
