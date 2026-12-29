module.exports = function (configuration) {
  configuration.module.rules.push({
    test: /RobotoCondensed-LICENSE\.txt$/,
    type: 'asset/resource',
    generator: { filename: '[name]_[contenthash][ext]' }
  });
};
