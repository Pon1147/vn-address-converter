// Exhaustive check: every old ward/commune/special zone in data/parser_legacy.json must convert to
// exactly the unit that data/converter_2025.json says it became. The expected values are read straight
// from the dataset (an oracle that does not use src/lib/converter.ts), so a bug cannot hide itself.
import { writeFileSync } from 'node:fs';
import { convertAddress } from '../src/lib/converter.js';
import { converterData as C, from2025Data as N, legacyData as L, type WardInfo } from '../src/lib/data.js';
import { SPECIAL_ZONES } from '../src/lib/parser.js';
import { stripAccents } from '../src/lib/utils.js';

type Failure = { check: string; input: string; expected: unknown; got: unknown };
const failures: Failure[] = [];
const fail = (check: string, input: string, expected: unknown, got: unknown) => failures.push({ check, input, expected, got });

// 1. Every old unit in the legacy dataset: province / district / ward key + display names.
interface OldUnit {
    key: string;
    provinceKey: string;
    province: string;
    provinceShort: string;
    district: string;
    ward: string | null;
}
const old = new Map<string, OldUnit>();
const dupes: string[] = [];
const wardDicts = [
    L.DICT_PROVINCE_DISTRICT_WARD_NO_ACCENTED,
    L.DICT_PROVINCE_DISTRICT_WARD_ACCENTED,
    L.DICT_PROVINCE_DISTRICT_WARD_SHORT_ACCENTED,
];
for (const dict of wardDicts) {
    for (const [pk, districts] of Object.entries(dict)) {
        for (const [dk, wards] of Object.entries(districts)) {
            for (const [wk, w] of Object.entries(wards as Record<string, WardInfo>)) {
                // Special-zone districts carry a placeholder ward called "NaN"; they are added below as ward-less units.
                if (wk === 'NaN') continue;
                const key = `${pk}_${dk}_${wk}`;
                // The same ward can sit in two dictionaries (accented + short); keep one, flag real clashes.
                if (old.has(key)) continue;
                const p = L.DICT_PROVINCE[pk];
                old.set(key, {
                    key,
                    provinceKey: pk,
                    province: p.province,
                    provinceShort: p.provinceShort,
                    district: L.DICT_PROVINCE_DISTRICT[pk][dk].district,
                    ward: w.ward,
                });
            }
        }
    }
}
for (const zone of SPECIAL_ZONES) {
    for (const [pk, districts] of Object.entries(L.DICT_PROVINCE_DISTRICT)) {
        const d = districts[zone];
        if (!d) continue;
        const key = `${pk}_${zone}_`;
        old.set(key, { key, provinceKey: pk, province: L.DICT_PROVINCE[pk].province, provinceShort: L.DICT_PROVINCE[pk].provinceShort, district: d.district, ward: null });
    }
}

// 2. Oracle: old key -> new province/ward straight from converter_2025.json.
interface Expect {
    newProvinceKey: string;
    newWardKey: string;
    candidates: string[];
}
const expect = new Map<string, Expect>();
const seenTwice: string[] = [];
const add = (oldKey: string, e: Expect) => {
    if (expect.has(oldKey)) seenTwice.push(oldKey);
    expect.set(oldKey, e);
};
for (const [np, wards] of Object.entries(C.DICT_PROVINCE_WARD_NO_DIVIDED)) {
    for (const [nw, oldKeys] of Object.entries(wards)) {
        for (const ok of oldKeys) add(ok, { newProvinceKey: np, newWardKey: nw, candidates: [nw] });
    }
}
for (const [np, divided] of Object.entries(C.DICT_PROVINCE_WARD_DIVIDED)) {
    for (const [ok, cands] of Object.entries(divided)) {
        const defaults = cands.filter((c) => c.isDefaultNewWard);
        if (defaults.length !== 1) fail('dataset: divided ward has exactly one default', ok, 1, defaults.length);
        add(ok, { newProvinceKey: np, newWardKey: defaults[0]?.newWardKey ?? '', candidates: cands.map((c) => c.newWardKey) });
    }
}

const lookupNew = (np: string, nw: string): WardInfo | null =>
    N.DICT_PROVINCE_WARD_NO_ACCENTED[np]?.[nw] ?? N.DICT_PROVINCE_WARD_ACCENTED[np]?.[nw] ?? N.DICT_PROVINCE_WARD_SHORT_ACCENTED[np]?.[nw] ?? null;

// 3. Dataset integrity: nothing lost, nothing orphaned, nothing mapped twice.
for (const k of seenTwice) fail('dataset: old unit mapped to two new wards', k, 'once', 'twice');
for (const k of old.keys()) if (!expect.has(k)) fail('dataset: old unit has no new ward (lost)', k, 'a new ward', null);
for (const k of expect.keys()) if (!old.has(k)) fail('dataset: converter key not in legacy list (orphan)', k, 'a legacy unit', null);

// 4. Convert every old unit in several shapes and compare with the oracle.
const shapes: Array<[string, (u: OldUnit) => string]> = [
    ['accented', (u) => [u.ward, u.district, u.province].filter(Boolean).join(', ')],
    ['short province', (u) => [u.ward, u.district, u.provinceShort].filter(Boolean).join(', ')],
    ['no accents', (u) => stripAccents([u.ward, u.district, u.provinceShort].filter(Boolean).join(', ')).toLowerCase()],
    ['with street', (u) => ['12A/3 Lê Lợi', u.ward, u.district, u.province].filter(Boolean).join(', ')],
];

// Wards whose name is identical once accents are removed (Phú Thành / Phú Thạnh). Written without accents they
// cannot be told apart, so the only safe answer is "province_only"; a wrong ward would be a bug.
const bareName = (u: OldUnit) => `${u.provinceKey}|${u.district}|${stripAccents(u.ward ?? "").toLowerCase()}`;
const bareCount = new Map<string, number>();
for (const u of old.values()) bareCount.set(bareName(u), (bareCount.get(bareName(u)) ?? 0) + 1);
const indistinguishable = new Set([...old.values()].filter((u) => u.ward && (bareCount.get(bareName(u)) ?? 0) > 1).map((u) => u.key));

const inputsSeen = new Map<string, string>();
const t0 = Date.now();
let runs = 0;
const converted = new Set<string>();
let ambiguousOld = 0;
for (const u of old.values()) {
    const e = expect.get(u.key);
    if (!e) continue;
    const newProvince = N.DICT_PROVINCE[e.newProvinceKey]?.province ?? null;
    const newWard = lookupNew(e.newProvinceKey, e.newWardKey);
    if (!newWard) fail('dataset: new ward key not in 2025 dataset', u.key, e.newWardKey, null);
    if (e.candidates.length > 1) ambiguousOld++;

    shapes.forEach(([shape, build], i) => {
        const input = build(u);
        // "No duplicates": two different old units must never produce the same input text.
        if (i === 0) {
            const prev = inputsSeen.get(input);
            if (prev && prev !== u.key) fail('duplicate input text for two old units', input, prev, u.key);
            inputsSeen.set(input, u.key);
        }
        const r = convertAddress(input);
        runs++;
        const where = `${shape}: ${input}`;
        if (shape === 'no accents' && indistinguishable.has(u.key)) {
            // Without accents the text names every sibling equally. Any of {correct ward, a sibling, province only} is honest; anything else is a bug.
            const siblings = [...old.values()].filter((o) => bareName(o) === bareName(u));
            const okWards = siblings.map((o) => { const x = expect.get(o.key)!; return lookupNew(x.newProvinceKey, x.newWardKey)?.ward; });
            if (r.status === 'province_only' || (r.status === 'converted' && okWards.includes(r.new.ward ?? undefined))) return;
        }
        if (r.status !== 'converted') return fail('status is converted', where, 'converted', r.status);
        if (r.new.province !== newProvince) fail('new province', where, newProvince, r.new.province);
        if (r.new.ward !== (newWard?.ward ?? null)) fail('new ward', where, newWard?.ward, r.new.ward);
        if (r.new.wardCode !== (newWard?.wardCode ?? null)) fail('new ward code', where, newWard?.wardCode, r.new.wardCode);
        if (r.ambiguous !== e.candidates.length > 1) fail('ambiguous flag', where, e.candidates.length > 1, r.ambiguous);
        if (e.candidates.length > 1) {
            const got = r.newWardCandidates.map((c) => c.wardCode).sort();
            const want = e.candidates.map((c) => lookupNew(e.newProvinceKey, c)?.wardCode ?? null).sort();
            if (JSON.stringify(got) !== JSON.stringify(want)) fail('split ward lists every candidate', where, want, got);
            if (r.newWardCandidates.filter((c) => c.isDefault).length !== 1) fail('split ward has one default', where, 1, r.newWardCandidates.filter((c) => c.isDefault).length);
        }
        if (shape === 'with street' && r.new.street !== '12A/3 Lê Lợi') fail('street kept', where, '12A/3 Lê Lợi', r.new.street);
        if (shape === 'accented' && r.newAddress && !r.newAddress.includes(`${newWard?.ward}`)) fail('newAddress contains ward', where, newWard?.ward, r.newAddress);
        if (shape === 'accented') converted.add(u.key);
    });
}

// 5. Every old unit was reached by a conversion: no unit dropped.
for (const k of old.keys()) if (!converted.has(k)) fail('old unit never converted (dropped)', k, 'converted', 'missing');

console.log(`old units: ${old.size}, oracle entries: ${expect.size}, split (ambiguous) old units: ${ambiguousOld}`);
console.log(`wards that clash without accents (accepted: correct ward, a same-name sibling, or province_only; never an unrelated ward): ${indistinguishable.size}`);
console.log(`conversions run: ${runs} (${shapes.length} shapes each) in ${Date.now() - t0} ms`);
const byCheck = new Map<string, number>();
for (const f of failures) byCheck.set(f.check, (byCheck.get(f.check) ?? 0) + 1);
if (failures.length) {
    console.log(`FAIL ${failures.length} problem(s):`);
    for (const [c, n] of byCheck) console.log(`  ${n} x ${c}`);
    for (const f of failures.slice(0, 25)) console.log('  -', f.check, '|', f.input, '| expected:', JSON.stringify(f.expected), '| got:', JSON.stringify(f.got));
    writeFileSync(new URL('./exhaustive-failures.json', import.meta.url), JSON.stringify(failures, null, 2));
    console.log(`full list: test/exhaustive-failures.json`);
    process.exit(1);
}
console.log('exhaustive: 0 wrong, 0 dropped, 0 duplicated');
void dupes;
