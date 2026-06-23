module.exports = {
  preset: '@react-native/jest-preset',
  moduleNameMapper: {
    '^react-native-shared-container$': '<rootDir>/test/sharedSessionMock.ts',
  },
};
