const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");
const { mkdtemp, rm } = require("node:fs/promises");
const { runTests } = require("@vscode/test-electron");

async function main() {
    const projectPath = resolve(__dirname, "..");
    const extensionDevelopmentPath = process.argv[2] ? resolve(process.argv[2]) : projectPath;
    const directory = await mkdtemp(join(tmpdir(), "english-word-completion-test-"));
    try {
        const userData = join(directory, "profile");
        await runTests({
            extensionDevelopmentPath,
            extensionTestsPath: join(projectPath, "test", "vscode.cjs"),
            vscodeExecutablePath: process.env.VSCODE_EXECUTABLE || undefined,
            launchArgs: ["--user-data-dir", userData, "--extensions-dir", join(directory, "extensions"),
                "--disable-workspace-trust", "--skip-welcome", "--skip-release-notes", "--disable-gpu"],
        });
    } finally {
        await rm(directory, { recursive: true, force: true, maxRetries: 2 }).catch(error => console.error(error.message));
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
