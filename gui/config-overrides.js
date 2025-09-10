const { override } = require('customize-cra');

module.exports = override((config) => {
    // This rule directly targets the root cause of the "fully specified" error
    // by telling Webpack to be less strict about file extensions for .mjs files.
    config.module.rules.push({
        test: /\.m?js/,
        resolve: {
            fullySpecified: false,
        },
    });

    return config;
});