import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * app.json is the base config; this file only adds what depends on the build.
 *
 * Plain-HTTP (cleartext) traffic is allowed only where it is needed: development
 * and preview builds talk to a local API over http://10.0.2.2:3000. Production
 * builds use HTTPS only, so they carry no ATS exception (which App Review asks
 * to justify) and Android blocks cleartext by default.
 *
 * EAS sets EAS_BUILD_PROFILE while resolving the config for a build. Local
 * `expo run` / `expo start` have no profile and keep cleartext on, as before.
 */
const isProductionBuild = process.env.EAS_BUILD_PROFILE === 'production';

export default ({ config }: ConfigContext): ExpoConfig => {
  const base = config as ExpoConfig;
  const allowCleartext = !isProductionBuild;

  return {
    ...base,
    ios: {
      ...base.ios,
      infoPlist: {
        ...base.ios?.infoPlist,
        ...(allowCleartext ? { NSAppTransportSecurity: { NSAllowsArbitraryLoads: true } } : {}),
      },
    },
    plugins: [
      ...(base.plugins ?? []),
      ['expo-build-properties', { android: { usesCleartextTraffic: allowCleartext } }],
    ],
  };
};
