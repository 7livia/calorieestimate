// babel.config.js
// Only the worklets-core plugin: VisionCamera v3 frame processors run on
// react-native-worklets-core.
//
// Do NOT add 'react-native-reanimated/plugin' here. When both plugins run,
// Reanimated's takes over and leaves nested worklets (e.g. the callbacks passed
// to runAtTargetFps / runAsync) undecorated, which crashes the camera with
// "Regular javascript function '' cannot be shared". The app doesn't use
// Reanimated animations, so its plugin isn't needed.
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-worklets-core/plugin'],
};
