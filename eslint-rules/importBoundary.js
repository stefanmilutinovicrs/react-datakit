// The library imports itself through relative paths, so the build bundles it; only the demo
// imports the package by name, so it reads like app code that can be copied out.

/** `no-restricted-imports` options for library code in src/, outside the demo. */
export const libraryImports = {
  patterns: [
    {
      group: ['react-datakit', 'react-datakit/*'],
      message: 'Only src/demo imports the package by name; library code uses relative paths.',
    },
  ],
};

/** `no-restricted-imports` options for src/demo, which may still use the test helpers. */
export const demoImports = {
  patterns: [
    {
      regex: String.raw`^\.\.(/(index(\.tsx?)?|(combobox|multiselect|daterangepicker|filterbar|sparkline|shared|styles)(/.*)?))?$`,
      message: "The demo imports the package entries ('react-datakit/filterbar'), like an app.",
    },
  ],
};
