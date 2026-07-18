---
paths: "**/*.test.js", "**/*.spec.js"
---

# Testing

This project has no test suite and none is wanted at this size — the CRA
`test` script was deliberately removed from `frontend/package.json`.

- Don't add a test framework, test files, or test scripts unless the user
  explicitly asks for one.
- If the user does ask for tests, ask what framework they want first rather
  than defaulting to Jest/CRA's built-in test runner — none is currently
  configured or implied by any dependency.
- Verify changes by reasoning through the code path and, where practical,
  running the app locally (`cd backend && npm start`, `cd frontend && npm
  start`) rather than writing automated tests.
