import { readFileSync } from 'node:fs';
import { convertAddress } from '../src/lib/converter.js';

let failed = 0;
function check(name: string, cond: boolean, detail?: unknown) {
    if (cond) {
        console.log(`ok   ${name}`);
    } else {
        failed++;
        console.log(`FAIL ${name}`, detail ?? '');
    }
}

// Expected values looked up in data/converter_2025.json.
const cases: Array<[string, string, string, string | null]> = [
    // input, new province, new ward, street
    ['Số 1 Đại Cồ Việt, Phường Bách Khoa, Quận Hai Bà Trưng, Hà Nội', 'Thành phố Hà Nội', 'Phường Bạch Mai', 'Số 1 Đại Cồ Việt'],
    ['so 1 dai co viet, phuong bach khoa, quan hai ba trung, ha noi', 'Thành phố Hà Nội', 'Phường Bạch Mai', null],
    ['123 Nguyễn Văn Linh, Phường Tân Phong, Quận 7, TP.HCM', 'Thành phố Hồ Chí Minh', 'Phường Tân Hưng', '123 Nguyễn Văn Linh'],
    ['Phường 14, Quận Gò Vấp, Thành phố Hồ Chí Minh', 'Thành phố Hồ Chí Minh', 'Phường An Hội Tây', null],
];
for (const [input, province, ward, street] of cases) {
    const r = convertAddress(input);
    check(`convert: ${input}`, r.new.province === province && r.new.ward === ward && (street === null || r.new.street === street), {
        got: [r.new.province, r.new.ward, r.new.street],
    });
}

// Split ward: old Xã Tân Thạnh (Thới Lai, Cần Thơ) became two new wards; default is Xã Trường Thành.
const split = convertAddress('Xã Tân Thạnh, Huyện Thới Lai, Cần Thơ');
check('split ward is flagged ambiguous', split.ambiguous && split.newWardCandidates.length === 2, split);
check('split ward picks default', split.newWardCandidates.some((c) => c.isDefault && c.ward === split.new.ward), split.new.ward);

// Province only and garbage input.
check('province only', convertAddress('Quận Ba Đình, Hà Nội').status === 'province_only');
check('not found', convertAddress('random text').status === 'not_found');
check('empty input', convertAddress('').status === 'not_found');

// Coverage on the 10,687 ward/district/province rows that ship with vietnamadminunits.
const rows = readFileSync(new URL('./legacy-sample.csv', import.meta.url), 'utf8').trim().split(/\r?\n/).slice(1);
let converted = 0;
let ambiguous = 0;
const t0 = Date.now();
for (const row of rows) {
    const r = convertAddress(row.split(',').join(', '));
    if (r.status === 'converted') converted++;
    if (r.ambiguous) ambiguous++;
}
const pct = (100 * converted) / rows.length;
console.log(`coverage: ${converted}/${rows.length} converted (${pct.toFixed(1)}%), ${ambiguous} ambiguous, ${Date.now() - t0} ms`);
check('coverage >= 95%', pct >= 95);

if (failed) {
    console.log(`${failed} check(s) failed`);
    process.exit(1);
}
console.log('all checks passed');
