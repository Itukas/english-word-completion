# English Word Completion

VS Code 桌面扩展。在编辑器中输入英语前缀，补全菜单会显示单词、音标和中文释义。选中条目后接受建议即可插入英文。词库在首次查询时加载到内存，之后使用二分查找，每次最多返回 20 条。继续输入时，如果已有结果被截断，扩展会从完整词库重新查询。

## 安装与使用

1. 在 VS Code 的扩展面板中选择 **从 VSIX 安装**，打开构建得到的 `.vsix`。词库随扩展安装，首次补全时自动加载。
2. 在 Java、纯文本或 Markdown 文件里输入 `l`、`li` 或 `lik`。若自动建议未弹出，检查 VS Code 的 `editor.quickSuggestions`，或用 `Ctrl+Space` 手动触发。

## 设置

在 VS Code 设置中搜索「英文单词补全」，也可以直接编辑 `settings.json`。

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `englishWordCompletion.languages` | `["plaintext", "markdown", "java"]` | 启用补全的 VS Code 语言 ID。设为 `[]` 可关闭所有语言的补全。 |
| `englishWordCompletion.minPrefixLength` | `1` | 至少输多少个前缀字符后才查询词库。可设为 1–20，支持按语言设置。 |
| `englishWordCompletion.maxResults` | `20` | 每次查询最多显示多少条词库建议。可设为 1–20，支持按语言设置。 |

`languages` 接受 VS Code 已注册的语言 ID。常见值包括 JavaScript（`javascript`）、TypeScript（`typescript`）、Python（`python`）、JSON（`json`）、YAML（`yaml`）和 HTML（`html`）。可在命令面板运行「更改语言模式」查看当前安装支持的语言。自定义列表会替换默认列表，升级前已经设置过此项时，重置该设置即可采用新版默认值。

下面的配置在保留默认语言的基础上启用 TypeScript，并让 Java 从两个字符开始补全。

```jsonc
{
    "englishWordCompletion.languages": ["plaintext", "markdown", "java", "typescript"],
    "englishWordCompletion.maxResults": 10,
    "[java]": {
        "englishWordCompletion.minPrefixLength": 2
    }
}
```

## 词库来源

词库是 UTF-8 JSON 数组。每条包含 `word`，可选 `phonetic0`、`phonetic1` 和 `trans`。释义项使用 `cn` 和可选的 `pos`。缺少音标或释义的条目仍可提供英文补全。扩展会跳过空白词条以及单词中含有换行的词条。

扩展使用仓库根目录已上传的 `merged_words.json`，离线读取。词库原始来源的再分发授权尚未确认。

## 构建和测试

开发环境需要 Node.js 20 或以上版本。

```sh
npm ci
npm test
npm run test:vscode
npm run package
```

`npm run test:vscode` 在全新的 VS Code 用户配置中验证内置词库。可用 `VSCODE_EXECUTABLE` 指定已安装的 VS Code 可执行文件。要验证打包内容，解压 VSIX 后可运行 `npm run test:vscode -- <解压目录>/extension`。
