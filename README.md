# English Word Completion

VS Code 桌面扩展。在编辑器中输入英语前缀，补全菜单会显示单词、音标和中文释义。选中条目后接受建议即可插入英文。词库在首次查询时加载到内存，之后使用二分查找，每次最多返回 20 条。继续输入时，如果已有结果被截断，扩展会从完整词库重新查询。

## 安装与使用

1. 在 VS Code 的扩展面板中选择 **从 VSIX 安装**，打开构建得到的 `.vsix`。
2. 打开命令面板，运行 **English Word Completion: Import Dictionary**，选取自己的 `merged_words.json`。导入后立即生效，并保存在 VS Code 本地扩展存储中。再次导入会替换当前词库。
3. 在纯文本或 Markdown 文件里输入 `l`、`li` 或 `lik`。若自动建议未弹出，检查 VS Code 的 `editor.quickSuggestions`，或用 `Ctrl+Space` 手动触发。

## 设置

| 设置 | 默认值 | 作用 |
| --- | --- | --- |
| `englishWordCompletion.languages` | `["plaintext", "markdown"]` | 启用补全的 VS Code 语言 ID。设为 `[]` 可关闭补全。 |
| `englishWordCompletion.minPrefixLength` | `1` | 输入多少个字符后开始查询。 |
| `englishWordCompletion.maxResults` | `20` | 每次最多返回多少条，可设为 1–20。 |

词库是 UTF-8 JSON 数组。每条包含 `word`，可选 `phonetic0`、`phonetic1` 和 `trans`。释义项使用 `cn` 和可选的 `pos`。缺少音标或释义的条目仍可提供英文补全。扩展会跳过空白词条以及单词中含有换行的词条。

## 词库来源

扩展使用本地导入的词库。用户提供的合并词库再分发授权未能确认，仓库和 VSIX 中均无词库文件。

## 构建和测试

开发环境需要 Node.js 20 或以上版本。

```sh
npm ci
npm test
npm run test:vscode
npm run package
```

`npm run test:vscode` 默认下载 VS Code 测试宿主。可用 `VSCODE_EXECUTABLE` 指定已安装的 VS Code 可执行文件。用 `TEST_DICTIONARY` 指定要在独立测试环境中加载的本地 JSON，可额外验证实际词库。
