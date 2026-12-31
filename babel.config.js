/** The Expo preset is what an app without this file gets. Only Jest needs the plugin, for `import()`. */
module.exports = (api) => {
  api.cache.using(() => process.env.NODE_ENV);
  return {
    presets: ['babel-preset-expo'],
    env: { test: { plugins: ['@babel/plugin-transform-dynamic-import'] } },
  };
};
