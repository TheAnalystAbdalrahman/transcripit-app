/**
 * Whether developer-only surfaces are available in this build.
 *
 * These let a build be pointed at an arbitrary host, which is invaluable when
 * testing one binary against an emulator, a LAN address and a tunnel — and is a
 * man-in-the-middle surface if it ships to real users. It must be impossible to
 * reach in a production build.
 *
 * `__DEV__` covers Metro. `EXPO_PUBLIC_ENABLE_DEV_TOOLS` lets an internal
 * preview build opt in explicitly; it is set per EAS profile and is absent from
 * the production profile, so production can only ever resolve to false.
 */
export const devToolsEnabled: boolean =
  __DEV__ || process.env.EXPO_PUBLIC_ENABLE_DEV_TOOLS === 'true';
