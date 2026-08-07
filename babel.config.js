module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // babel-preset-expo auto-adds react-native-worklets/plugin when the package
    // is installed, which is what Reanimated 4 requires. Listing a Reanimated
    // plugin here as well would double-apply the transform.
  };
};
