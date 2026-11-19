// https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/ (웹에서 expo-sqlite를 쓰기 위한 설정)
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// 웹용 SQLite(wasm) 파일을 자산으로 다룬다.
config.resolver.assetExts.push('wasm');

// 웹 SQLite가 쓰는 SharedArrayBuffer를 허용하는 헤더
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    middleware(req, res, next);
  };
};

module.exports = config;
