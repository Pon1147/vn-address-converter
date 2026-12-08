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

// Regression: wards whose names collide once accents are removed (Phú Thành / Phú Thạnh, Nga Thanh / Nga Thành)
// are matched through the accented dictionary. The street must still stop before the ward.
const collide = convertAddress('88 Trần Phú, Xã Phú Thành, Huyện Phú Tân, An Giang');
check('accent-colliding ward: street excludes ward', collide.old.street === '88 Trần Phú', collide.old.street);
check(
    'accent-colliding ward: new address has one ward',
    collide.newAddress === '88 Trần Phú, Xã Chợ Vàm, Tỉnh An Giang',
    collide.newAddress,
);

// Special zones have no ward level: the district itself becomes one "Đặc khu".
const zones: Array<[string, string, string]> = [
    ['Huyện Lý Sơn, Quảng Ngãi', 'Đặc khu Lý Sơn', 'Tỉnh Quảng Ngãi'],
    ['Huyện Cồn Cỏ, Quảng Trị', 'Đặc khu Cồn Cỏ', 'Tỉnh Quảng Trị'],
    ['Huyện Côn Đảo, Bà Rịa - Vũng Tàu', 'Đặc khu Côn Đảo', 'Thành phố Hồ Chí Minh'],
];
for (const [input, ward, province] of zones) {
    const r = convertAddress(input);
    check(`special zone: ${input}`, r.new.ward === ward && r.new.province === province, [r.new.ward, r.new.province]);
}

// More split wards (Cần Thơ): the default is chosen and every candidate is listed.
const splitCases: Array<[string, string, string]> = [
    ['Phường Bùi Hữu Nghĩa, Quận Bình Thủy, Cần Thơ', 'Phường Bình Thủy', 'Phường Cái Khế'],
    ['Xã Thạnh Quới, Huyện Vĩnh Thạnh, Cần Thơ', 'Xã Thạnh Quới', 'Xã Gia Hòa'],
];
for (const [input, def, other] of splitCases) {
    const r = convertAddress(input);
    const names = r.newWardCandidates.map((c) => c.ward);
    check(`split ward: ${input}`, r.ambiguous && r.new.ward === def && names.includes(def) && names.includes(other), { ward: r.new.ward, names });
}

// Street shapes: house numbers with "/" and "-", and no accents at all.
// Checked on the fields the user sees (new.street, newAddress), not only on the parsed old address.
const streets: Array<[string, string]> = [
    ['12A/3 Lê Lợi, Phường Bách Khoa, Quận Hai Bà Trưng, Hà Nội', '12A/3 Lê Lợi'],
    ['Số 5 Ngõ 12 - Đường Láng, Phường Bách Khoa, Quận Hai Bà Trưng, Hà Nội', 'Số 5 Ngõ 12 - Đường Láng'],
    ['88 tran phu, xa nga thanh, huyen nga son, thanh hoa', '88 Tran Phu'],
];
for (const [input, street] of streets) {
    const r = convertAddress(input);
    check(
        `street: ${input}`,
        r.status === 'converted' && r.new.street === street && r.newAddress?.startsWith(`${street}, `) === true,
        [r.new.street, r.newAddress],
    );
}

// Regression: a street that looks like a new ward name ("Trần Phú" is a ward in Thái Nguyên and Hải Phòng)
// must not change the ward chosen for the old address.
const lookalike = convertAddress('88 Trần Phú, Xã Văn Lang, Huyện Na Rì, Bắc Kạn');
check(
    'street that looks like a ward: new ward unchanged',
    lookalike.new.street === '88 Trần Phú' &&
        lookalike.newAddress === '88 Trần Phú, Xã Văn Lang, Tỉnh Thái Nguyên',
    [lookalike.new.street, lookalike.newAddress],
);

// Abbreviations: "P.", "Q.", "TP", "HN", "TPHCM" must not leave a stray "P" as the street.
const abbreviations: Array<[string, string, string, string | null]> = [
    ['P. Bách Khoa, Q. Hai Bà Trưng, HN', 'Thành phố Hà Nội', 'Phường Bạch Mai', null],
    ['123 Nguyễn Văn Linh, P.Tân Phong, Q7, TPHCM', 'Thành phố Hồ Chí Minh', 'Phường Tân Hưng', '123 Nguyễn Văn Linh'],
    ['p.14, q.gò vấp, tp hcm', 'Thành phố Hồ Chí Minh', 'Phường An Hội Tây', null],
];
for (const [input, province, ward, street] of abbreviations) {
    const r = convertAddress(input);
    check(
        `abbreviation: ${input}`,
        r.new.province === province && r.new.ward === ward && r.new.street === street,
        [r.new.province, r.new.ward, r.new.street, r.newAddress],
    );
}

// Huế (province key "thanhphohue") and the Thuận Hòa name clash that the parser hides on purpose.
const hue = convertAddress('Phường Phú Hội, Quận Thuận Hóa, Thành phố Huế');
check('Huế: Phú Hội becomes Phường Thuận Hóa', hue.new.ward === 'Phường Thuận Hóa' && hue.new.province === 'Thành phố Huế', [hue.new.ward, hue.new.province]);

// An address that is already in the new 34-province format is not an old address: it must never be
// turned into some unrelated ward. The province is recognised, the ward is not.
for (const input of ['Phường Bạch Mai, Thành phố Hà Nội', '12 Lê Lợi, Phường Bến Nghé, Thành phố Hồ Chí Minh', 'Đặc khu Côn Đảo, Thành phố Hồ Chí Minh']) {
    const r = convertAddress(input);
    check(`already new format: ${input}`, r.status === 'province_only' && r.new.ward === null, [r.status, r.new.ward]);
}

// Regression: a street named like a ward of a neighbouring district ("Lê Lợi") must not hijack the district
// when the real ward only exists in the accented dictionary (Nghi Văn / Nghi Vạn in Nghi Lộc).
const hijack = convertAddress('12A/3 Lê Lợi, Xã Nghi Văn, Huyện Nghi Lộc, Tỉnh Nghệ An');
check('street named like a neighbour ward: ward is Văn Kiều', hijack.new.ward === 'Xã Văn Kiều' && hijack.new.street === '12A/3 Lê Lợi', [hijack.new.ward, hijack.new.street]);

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
