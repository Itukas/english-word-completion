import * as vscode from "vscode";
import { boundedInteger, Dictionary, Word } from "./dictionary";

const settings = "englishWordCompletion";
const tokenPattern = /[A-Za-z]+(?:['’-][A-Za-z]+)*['’-]?/g;

export function activate(context: vscode.ExtensionContext): void {
    const dictionaryFile = vscode.Uri.joinPath(context.extensionUri, "merged_words.json");
    const output = vscode.window.createOutputChannel("English Word Completion");
    let dictionary: Promise<Dictionary | undefined> | undefined;
    let registration: vscode.Disposable | undefined;
    let enabledLanguages = new Set<string>();

    const loadDictionary = async () => {
        try {
            const bytes = await vscode.workspace.fs.readFile(dictionaryFile);
            return Dictionary.parse(Buffer.from(bytes).toString("utf8"));
        } catch (error) {
            output.appendLine(`Could not load merged_words.json: ${String(error)}`);
            return undefined;
        }
    };

    const provider: vscode.CompletionItemProvider = {
        async provideCompletionItems(document, position, cancellation) {
            if (!enabledLanguages.has(document.languageId)) {
                return;
            }

            const match = tokenAt(document.lineAt(position.line).text, position.character);
            if (!match) {
                return;
            }
            const prefix = match[0].slice(0, position.character - match.index);
            const config = vscode.workspace.getConfiguration(settings, document);
            if (prefix.length < boundedInteger(config.get("minPrefixLength"), 1)) {
                return;
            }

            const index = await (dictionary ??= loadDictionary());
            if (!index || cancellation.isCancellationRequested) {
                return;
            }
            const { words, hasMore } = index.search(prefix, boundedInteger(config.get("maxResults"), 20));
            const start = position.with(undefined, match.index);
            const insert = new vscode.Range(start, position);
            const replace = new vscode.Range(start, position.with(undefined, match.index + match[0].length));
            const items = words.map((entry, rank) => completion(entry, rank, insert, replace));
            return new vscode.CompletionList(items, hasMore);
        },
    };

    const register = () => {
        registration?.dispose();
        const setting = vscode.workspace.getConfiguration(settings).get<unknown>("languages");
        const languages = Array.isArray(setting) ? setting.filter(language => typeof language === "string" && language.length > 0) : [];
        enabledLanguages = new Set(languages);
        const selectors = [...enabledLanguages].map(language => ({ language }));
        registration = selectors.length ? vscode.languages.registerCompletionItemProvider(selectors, provider) : undefined;
    };

    register();
    context.subscriptions.push(
        output,
        { dispose: () => registration?.dispose() },
        vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration(`${settings}.languages`)) {
                register();
            }
        }),
    );
}

function tokenAt(line: string, column: number): RegExpExecArray | undefined {
    for (const match of line.matchAll(tokenPattern)) {
        if (match.index >= column) {
            break;
        }
        if (column <= match.index + match[0].length) {
            return match;
        }
    }
}

function completion(word: Word, rank: number, inserting: vscode.Range, replacing: vscode.Range): vscode.CompletionItem {
    const phonetics = word.phonetics.map(ipa => `/${ipa}/`).join(" · ");
    const description = [phonetics, word.definitions[0]].filter(Boolean).join("  ");
    const item = new vscode.CompletionItem({ label: word.word, description }, vscode.CompletionItemKind.Text);
    item.insertText = word.word;
    item.filterText = word.word;
    item.range = { inserting, replacing };
    item.sortText = String(rank).padStart(2, "0");
    item.detail = word.definitions.join("；");
    const documentation = new vscode.MarkdownString();
    documentation.appendText([phonetics, ...word.definitions].filter(Boolean).join("\n\n"));
    item.documentation = documentation;
    return item;
}
