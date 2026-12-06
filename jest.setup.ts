// AsyncStorage is a native module; Jest has no native side, so use the
// package's own in-memory mock everywhere.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
