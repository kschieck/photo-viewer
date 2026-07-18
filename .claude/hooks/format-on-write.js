// PostToolUse hook: formats backend/**/*.js and frontend/src/**/*.js with
// Prettier after Write/Edit, using the project's local install (no network).
const { execFileSync } = require("child_process");
const path = require("path");

let input = "";
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
    let filePath;
    try {
        filePath = JSON.parse(input).tool_input.file_path;
    } catch (e) {
        return;
    }
    if (!filePath || !filePath.endsWith(".js")) return;

    const relative = path.relative(process.cwd(), filePath).split(path.sep);
    const inBackend = relative[0] === "backend";
    const inFrontendSrc = relative[0] === "frontend" && relative[1] === "src";
    if (!inBackend && !inFrontendSrc) return;

    try {
        execFileSync(
            "npx",
            ["--no-install", "prettier", "--config", "./.prettierrc", "--write", filePath],
            { stdio: "ignore" }
        );
    } catch (e) {
        // Formatting failure shouldn't block the tool call.
    }
});
