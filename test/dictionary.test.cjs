const assert = require("node:assert/strict");
const { test } = require("node:test");
const { Dictionary } = require("../dist/dictionary");

test("sorts unsorted input, deduplicates case-insensitively and handles missing metadata", () => {
    const dictionary = Dictionary.parse("\uFEFF" + JSON.stringify([
        { word: "listen" },
        { word: " Like ", phonetic0: "laɪk", phonetic1: "laɪk", trans: [{ pos: "v.", cn: "喜欢" }, null] },
        { word: "like" },
        { word: "less" },
        { word: "look up", trans: [{ cn: "查找" }] },
        { word: "gym\nn" },
        { word: "" },
        null,
    ]));
    assert.equal(dictionary.size, 4);
    assert.deepEqual(dictionary.search("LI").words, [
        { word: "Like", phonetics: ["laɪk"], definitions: ["v. 喜欢"] },
        { word: "listen", phonetics: [], definitions: [] },
    ]);
    assert.equal(dictionary.search("look u").words[0].word, "look up");
    assert.deepEqual(dictionary.search(""), { words: [], hasMore: false });
    assert.deepEqual(dictionary.search("z"), { words: [], hasMore: false });
});

test("caps broad queries and finds matches beyond the first page on refinement", () => {
    const rows = Array.from({ length: 26 }, (_, i) => ({ word: "la" + String.fromCharCode(97 + i) }));
    const dictionary = Dictionary.parse(JSON.stringify([...rows, { word: "like" }]));
    assert.equal(dictionary.search("l", 100).words.length, 20);
    assert.equal(dictionary.search("l").hasMore, true);
    assert.equal(dictionary.search("li").words[0].word, "like");
    assert.equal(dictionary.search("li").hasMore, false);
    assert.equal(dictionary.search("l", 2).words.length, 2);
    assert.equal(Dictionary.parse(JSON.stringify(rows.slice(0, 20))).search("l").hasMore, false);
});

test("rejects malformed inputs", () => {
    assert.throws(() => Dictionary.parse("{}"), /JSON array/);
    assert.throws(() => Dictionary.parse("[]"), /no usable English entries/);
    assert.throws(() => Dictionary.parse("invalid JSON"), SyntaxError);
});
