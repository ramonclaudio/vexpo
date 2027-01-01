const { getDefaultConfig } = require("expo/metro-config");

const { dependencies } = require("./react-native.config");

const config = getDefaultConfig(__dirname);

config.resolver.blockList = [
  config.resolver.blockList,
  ...Object.keys(dependencies).map((name) => new RegExp(`/node_modules/${name}/`)),
].flat();

module.exports = config;
