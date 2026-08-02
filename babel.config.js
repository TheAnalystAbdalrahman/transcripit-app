module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Reanimated 3 uses its own Babel plugin. (Reanimated 4 replaced this with
    // react-native-worklets/plugin, but 4.x is New-Architecture-only and this
    // app targets the old architecture so react-native-track-player compiles.)
    plugins: ['react-native-reanimated/plugin'],
  };
};
