const js = require("@eslint/js");
const globals = require("globals");
const hooks = require("eslint-plugin-react-hooks");

module.exports = [
  js.configs.recommended,
  {
    files: ["src/**/*.{js,jsx}"],
    languageOptions: { globals: { ...globals.browser, process: "readonly" }, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
      "no-unused-vars": ["warn", { args: "none", caughtErrors: "none" }],
      "no-constant-binary-expression": "warn",
      "no-empty": ["warn", { allowEmptyCatch: true }],
    },
  },
];
