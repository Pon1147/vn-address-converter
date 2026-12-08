// Text helpers ported from vietnamadminunits (MIT, Tran Ngoc Minh Hieu).

/** Remove Vietnamese diacritics, like Python's `unidecode` for Vietnamese text. */
export function stripAccents(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .normalize('NFC');
}

/** NFC normalise, fix quotes and dashes, collapse whitespace. */
export function unicodeNormalize(text: string): string {
    let t = text.normalize('NFC');
    t = t.replace(/’/g, "'").replace(/‘/g, "'").replace(/“/g, '"').replace(/”/g, '"');
    t = t.replace(/-/g, ' - ');
    t = t.replace(/\s+/g, ' ');
    t = t.replace(/'\s+/g, "'");
    return t.trim();
}

function escapeRegExp(s: string): string {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Keep only letters, digits, underscore and the `keep` characters; optionally strip accents; lowercase. */
export function keyNormalize(text: string, keep: string[] = [], decode = true): string {
    const keepSet = keep.map(escapeRegExp).join('');
    const pattern = new RegExp(`[^\\p{L}\\p{N}_${keepSet}]+`, 'gu');
    const source = decode ? stripAccents(text) : text;
    return source.replace(pattern, '').toLowerCase().replace(/\s+/g, ' ');
}

/** Replace the right-most occurrence of `old` in `text`, applying the cut to `forText` when given. */
export function replaceFromRight(text: string, old: string, replacement = '', forText?: string): string {
    const pos = text.lastIndexOf(old);
    let t = forText ?? text;
    if (pos !== -1) {
        t = t.slice(0, pos) + replacement + t.slice(pos + old.length);
    }
    return t.trim();
}

const isCased = (c: string) => c.toLowerCase() !== c.toUpperCase();

/** Python's str.title(). */
export function pyTitle(text: string): string {
    let out = '';
    let prevCased = false;
    for (const c of text) {
        if (isCased(c)) {
            out += prevCased ? c.toLowerCase() : c.toUpperCase();
            prevCased = true;
        } else {
            out += c;
            prevCased = false;
        }
    }
    return out;
}

/** Return the last regex match of an alternation of keywords (longest first), or null. */
export function lastMatch(keywords: string[], text: string): string | null {
    if (keywords.length === 0) return null;
    const sorted = [...keywords].sort((a, b) => b.length - a.length);
    const re = new RegExp(sorted.map(escapeRegExp).join('|'), 'giu');
    let last: string | null = null;
    for (const m of text.matchAll(re)) last = m[0];
    return last;
}

/** Return the first regex match of an alternation of keywords, or null. */
export function firstMatch(keywords: string[], text: string): string | null {
    if (keywords.length === 0) return null;
    const re = new RegExp(keywords.map(escapeRegExp).join('|'), 'iu');
    const m = text.match(re);
    return m ? m[0] : null;
}

/** Extract the street part that precedes the matched admin units. */
export function extractStreet(address: string, addressKey: string, highestLevelKeyword: string | null): string | null {
    let streetKeyPart: string;
    if (highestLevelKeyword) {
        // addressKey has no accents, but the keyword can come from the accented dictionaries.
        const parts = addressKey.split(stripAccents(highestLevelKeyword))[0].split(',');
        streetKeyPart = (parts.length > 1 ? parts.slice(0, -1) : parts).join(',');
    } else {
        streetKeyPart = addressKey.split(',')[0].trim();
    }

    const addressNorm = keyNormalize(address);
    const streetKeyNorm = keyNormalize(streetKeyPart);

    let commonPrefix = '';
    const n = Math.min(addressNorm.length, streetKeyNorm.length);
    for (let i = 0; i < n; i++) {
        if (addressNorm[i] === streetKeyNorm[i]) commonPrefix += addressNorm[i];
    }

    let matchResult = '';
    for (const ch of address) {
        const temp = matchResult + ch;
        const tk = keyNormalize(temp);
        if (tk === commonPrefix.slice(0, tk.length)) {
            matchResult = temp;
        } else {
            break;
        }
    }

    if (!matchResult) return null;
    // "P. Bách Khoa" or "12 Lê Lợi P. Bách Khoa": drop a unit abbreviation left dangling at the end of the street.
    const trimmed = matchResult.replace(/[\s,.]+$/u, '').replace(/(^|[\s,.])(p|q|x|h|tp|tx|tt)$/iu, '').replace(/[\s,.]+$/u, '').trim();
    const cleaned = pyTitle(trimmed);
    return cleaned || null;
}
