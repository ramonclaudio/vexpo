const { dependencies } = require("./package.json");

const unused = ["react-native-reanimated", "react-native-gesture-handler"].filter(
  (name) => !dependencies[name],
);

module.exports = {
  dependencies: Object.fromEntries(
    unused.map((name) => [name, { platforms: { ios: null, android: null } }]),
  ),
};
