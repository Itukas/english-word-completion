export interface Word {
    word: string;
    phonetics: string[];
    definitions: string[];
}

const hardLimit = 20;

function record(value: unknown): Record<string, unknown> | undefined {
    return value && typeof value === "object" ? value as Record<string, unknown> : undefined;
}

function clean(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
}

export function boundedInteger(value: unknown, fallback: number): number {
    return typeof value === "number" && Number.isInteger(value)
        ? Math.max(1, Math.min(hardLimit, value))
        : fallback;
}

export class Dictionary {
    private constructor(private readonly entries: Array<{key: string; value: Word}>) {}

    static parse(json: string): Dictionary {
        const input: unknown = JSON.parse(json.replace(/^\uFEFF/, ""));
        if (!Array.isArray(input)) {
            throw new Error("The dictionary must be a JSON array.");
        }

        const entries = new Map<string, Word>();
        for (const item of input) {
            const row = record(item);
            const word = clean(row?.word);
            const key = word.toLowerCase();
            if (!key || /[\r\n]/.test(word) || entries.has(key)) {
                continue;
            }

            const phonetics = [...new Set([clean(row?.phonetic0), clean(row?.phonetic1)].filter(Boolean))];
            const definitions = [];
            for (const part of Array.isArray(row?.trans) ? row.trans : []) {
                const translation = record(part);
                const chinese = clean(translation?.cn);
                if (chinese) {
                    definitions.push([clean(translation?.pos), chinese].filter(Boolean).join(" "));
                }
            }

            entries.set(key, { word, phonetics, definitions });
        }

        if (entries.size === 0) {
            throw new Error("The dictionary contains no usable English entries.");
        }
        const sorted = [...entries].map(([key, value]) => ({key, value}));
        sorted.sort((a, b) => a.key < b.key ? -1 : Number(a.key > b.key));
        return new Dictionary(sorted);
    }

    get size(): number {
        return this.entries.length;
    }

    search(prefix: string, requestedLimit = hardLimit): { words: Word[]; hasMore: boolean } {
        const words: Word[] = [];
        const key = prefix.toLowerCase();
        if (!key) {
            return { words, hasMore: false };
        }

        let left = 0;
        let right = this.entries.length;
        while (left < right) {
            const middle = Math.floor((left + right) / 2);
            if (this.entries[middle].key < key) {
                left = middle + 1;
            } else {
                right = middle;
            }
        }

        const limit = boundedInteger(requestedLimit, hardLimit);
        while (words.length < limit && this.entries[left]?.key.startsWith(key)) {
            words.push(this.entries[left].value);
            left++;
        }
        return { words, hasMore: this.entries[left]?.key.startsWith(key) ?? false };
    }
}
