const { tmpdir } = require("node:os");
const { join, resolve } = require("node:path");
const { copyFile, mkdir, mkdtemp, rm, writeFile } = require("node:fs/promises");
const { runTests } = require("@vscode/test-electron");

async function main() {
    const extensionDevelopmentPath = resolve(__dirname, "..");
    const directory = await mkdtemp(join(tmpdir(), "english-word-completion-test-"));
    try {
        const userData = join(directory, "profile");
        const globalStorage = join(userData, "User", "globalStorage", "itukas.english-word-completion");
        await mkdir(globalStorage, { recursive: true });
        const local = join(globalStorage, "dictionary.json");
        if (process.env.TEST_DICTIONARY) {
            await copyFile(process.env.TEST_DICTIONARY, local);
        } else {
            const words = Array.from({ length: 26 }, (_, i) => ({ word: "la" + String.fromCharCode(97 + i) }));
            words.push({ word: "like", phonetic0: "laɪk", trans: [{ pos: "v.", cn: "喜欢" }] });
            await writeFile(local, JSON.stringify(words));
        }

        await runTests({
            extensionDevelopmentPath,
            extensionTestsPath: join(extensionDevelopmentPath, "test", "vscode.cjs"),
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
