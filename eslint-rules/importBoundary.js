// The library imports itself through relative paths, so the build bundles it; only the examples
// import the package by name, so they read like app code and run on their own (StackBlitz).

/** `no-restricted-imports` options for library code in src/. */
export const libraryImports = {
  patterns: [
    {
      group: ['react-datakit', 'react-datakit/*'],
      message: 'Only examples/ imports the package by name; library code uses relative paths.',
    },
  ],
};

/** `no-restricted-imports` options for examples/<name>/src, which must not reach outside its example. */
export const exampleImports = {
  patterns: [
    {
      regex: String.raw`^(\.\./){2,}`,
      message:
        "An example runs on its own, so it imports the package entries ('react-datakit/filterbar') and nothing outside its folder.",
    },
  ],
};
