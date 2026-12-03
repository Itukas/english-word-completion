const assert = require("node:assert/strict");
const vscode = require("vscode");

function label(item) {
    return typeof item.label === "string" ? item.label : item.label.label;
}

async function complete(content, offset = content.length, language = "plaintext") {
    const document = await vscode.workspace.openTextDocument({ language, content });
    const list = await vscode.commands.executeCommand("vscode.executeCompletionItemProvider", document.uri, new vscode.Position(0, offset));
    const items = list.items.filter(item => typeof item.label === "object" && /^\d{2}$/.test(item.sortText ?? ""));
    return { items, isIncomplete: list.isIncomplete };
}

async function configure(key, value) {
    const changed = new Promise(resolve => {
        const subscription = vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration(`englishWordCompletion.${key}`)) {
                subscription.dispose();
                resolve();
            }
        });
    });
    await vscode.workspace.getConfiguration("englishWordCompletion").update(key, value, vscode.ConfigurationTarget.Global);
    await changed;
}

async function run() {
    const extension = vscode.extensions.getExtension("itukas.english-word-completion");
    assert.ok(extension);
    await extension.activate();

    const broad = await complete("l");
    assert.equal(broad.items.length, 20);
    assert.equal(broad.isIncomplete, true);
    assert.ok(!broad.items.some(item => label(item) === "like"));
    const narrow = await complete("文 likzz", 5);
    const like = narrow.items.find(item => label(item) === "like");
    assert.ok(like);
    assert.equal(like.insertText, "like");
    assert.match(like.label.description, /laɪk/);
    assert.match(like.detail, /喜欢/);
    assert.equal(like.range.inserting.start.character, 2);
    assert.equal(like.range.inserting.end.character, 5);
    assert.equal(like.range.replacing.end.character, 7);

    const java = await complete("class Example { void test() { lik", undefined, "java");
    const javaLike = java.items.find(item => label(item) === "like");
    assert.ok(javaLike, "Java completion should work with default settings");
    assert.match(javaLike.label.description, /laɪk/);
    assert.match(javaLike.detail, /喜欢/);

    await configure("maxResults", 2);
    assert.equal((await complete("l")).items.length, 2);
    await configure("minPrefixLength", 2);
    assert.equal((await complete("l")).items.length, 0);
    assert.ok((await complete("lik")).items.some(item => label(item) === "like"));
    await configure("languages", []);
    assert.equal((await complete("lik")).items.length, 0);
    console.log("VS Code completion tests passed.");
}

module.exports = { run };
