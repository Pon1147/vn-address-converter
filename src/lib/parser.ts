// Address parsers ported from vietnamadminunits (MIT, Tran Ngoc Minh Hieu).
import { legacyData as L, from2025Data as N, type WardInfo } from './data.js';
import { extractStreet, firstMatch, keyNormalize, lastMatch, replaceFromRight, unicodeNormalize } from './utils.js';

export interface AdminUnit {
    province: string | null;
    shortProvince: string | null;
    provinceCode: string | null;
    district: string | null;
    shortDistrict: string | null;
    districtType: string | null;
    districtCode: string | null;
    ward: string | null;
    shortWard: string | null;
    wardType: string | null;
    wardCode: string | null;
    street: string | null;
    latitude: number | null;
    longitude: number | null;
    provinceKey: string | null;
    districtKey: string | null;
    wardKey: string | null;
}

export function emptyUnit(): AdminUnit {
    return {
        province: null, shortProvince: null, provinceCode: null,
        district: null, shortDistrict: null, districtType: null, districtCode: null,
        ward: null, shortWard: null, wardType: null, wardCode: null,
        street: null, latitude: null, longitude: null,
        provinceKey: null, districtKey: null, wardKey: null,
    };
}

export function formatAddress(u: AdminUnit, withDistrict: boolean): string {
    const parts = withDistrict ? [u.street, u.ward, u.district, u.province] : [u.street, u.ward, u.province];
    return parts.filter(Boolean).join(', ');
}

function keyForKeyword<T>(dict: Record<string, T>, keyword: string | null, field: (v: T) => string[]): string | null {
    if (!keyword) return null;
    for (const [k, v] of Object.entries(dict)) {
        if (field(v).includes(keyword)) return k;
    }
    return null;
}

function allKeywords<T>(dict: Record<string, T>, field: (v: T) => string[]): string[] {
    return Object.values(dict).flatMap(field);
}

function findWard(addressKey: string, dict: Record<string, WardInfo>): [string | null, string | null] {
    const kw = lastMatch(allKeywords(dict, (v) => v.wardKeywords), addressKey);
    return [kw, keyForKeyword(dict, kw, (v) => v.wardKeywords)];
}

function assignWard(unit: AdminUnit, key: string, w: WardInfo) {
    unit.wardKey = key;
    unit.ward = w.ward;
    unit.shortWard = w.wardShort;
    unit.wardType = w.wardType;
    unit.wardCode = w.wardCode;
    unit.latitude = w.wardLat;
    unit.longitude = w.wardLon;
}

const LEGACY_PROVINCE_KW = allKeywords(L.DICT_PROVINCE, (v) => v.provinceKeywords);
const LEGACY_UNIQUE_DISTRICT_KW = allKeywords(L.DICT_UNIQUE_DISTRICT_PROVINCE, (v) => v.districtKeywords);
export const SPECIAL_ZONES = ['huyenbachlongvi', 'huyenconco', 'huyenhoangsa', 'huyenlyson', 'huyencondao'];

/** Parse an address in the old 63-province format (street, ward, district, province). */
export function parseLegacy(rawAddress: string, keepStreet = true, level: 1 | 2 | 3 = 3): AdminUnit {
    const unit = emptyUnit();
    const address = unicodeNormalize(rawAddress);
    let addressKey = keyNormalize(address, [',']);
    let addressKeyAccented = keyNormalize(address, [','], false);

    let districtKey: string | null = null;
    let wardKey: string | null = null;
    let wardKeyword: string | null = null;
    let tmpHidden: string | null = null;

    // Province
    const provinceKeyword = lastMatch(LEGACY_PROVINCE_KW, addressKey);
    let provinceKey = keyForKeyword(L.DICT_PROVINCE, provinceKeyword, (v) => v.provinceKeywords);
    if (provinceKeyword) {
        addressKeyAccented = replaceFromRight(addressKey, provinceKeyword, '', addressKeyAccented);
        addressKey = replaceFromRight(addressKey, provinceKeyword, '');
    }
    if (!provinceKey) {
        const dKw = lastMatch(LEGACY_UNIQUE_DISTRICT_KW, addressKey);
        districtKey = keyForKeyword(L.DICT_UNIQUE_DISTRICT_PROVINCE, dKw, (v) => v.districtKeywords);
        provinceKey = districtKey ? L.DICT_UNIQUE_DISTRICT_PROVINCE[districtKey]?.provinceKey ?? null : null;
        if (dKw) {
            addressKeyAccented = replaceFromRight(addressKey, dKw, '', addressKeyAccented);
            addressKey = replaceFromRight(addressKey, dKw, '');
        }
    }
    if (provinceKey) {
        const p = L.DICT_PROVINCE[provinceKey];
        unit.provinceKey = provinceKey;
        unit.province = p.province;
        unit.shortProvince = p.provinceShort;
        unit.provinceCode = p.provinceCode;
        unit.latitude = p.provinceLat;
        unit.longitude = p.provinceLon;
    }

    // District
    if (level >= 2 && provinceKey) {
        if (provinceKey === 'thanhphohue') {
            const hidden = ['phuongthuanhoa', 'phuongthuybieu', 'phuongthuyvan', 'phuongthuyxuan'];
            if (['thuậnhòa', 'thuậnhoà'].some((w) => addressKeyAccented.includes(w))) hidden.push('thuanhoa');
            tmpHidden = firstMatch(hidden, addressKey);
            if (tmpHidden) addressKey = addressKey.split(tmpHidden).join('TMP_HIDDEN_KEYWORD');
        }
        const restoreHidden = () => {
            if (tmpHidden) {
                addressKey = addressKey.split('TMP_HIDDEN_KEYWORD').join(tmpHidden);
                tmpHidden = null;
            }
        };

        const dictDistrict = L.DICT_PROVINCE_DISTRICT[provinceKey];
        if (!districtKey) {
            const dKw = lastMatch(allKeywords(dictDistrict, (v) => v.districtKeywords), addressKey);
            districtKey = keyForKeyword(dictDistrict, dKw, (v) => v.districtKeywords);
            if (dKw) {
                addressKeyAccented = replaceFromRight(addressKey, dKw, '', addressKeyAccented);
                addressKey = replaceFromRight(addressKey, dKw, '');
            }
        }

        const dictDivided = L.DICT_PROVINCE_DISTRICT_DIVIDED[provinceKey] ?? {};
        const pickFromDivided = (dividedKey: string) => {
            restoreHidden();
            const dw = dictDivided[dividedKey].districts;
            // Wards with accent-clashing names (Nghi Văn / Nghi Vạn) are listed only with accents, so look in the
            // accented text too and keep the match that ends furthest right (wards come after the street).
            const kws = allKeywords(dw, (v) => v.wardKeywords);
            const plain = lastMatch(kws, addressKey);
            const accent = lastMatch(kws, addressKeyAccented);
            const endOf = (kw: string | null, text: string) => (kw ? text.lastIndexOf(kw) + kw.length : -1);
            const wKw = endOf(accent, addressKeyAccented) > endOf(plain, addressKey) ? accent : plain;
            wardKeyword = wKw;
            let dk = keyForKeyword(dw, wKw, (v) => v.wardKeywords);
            if (!dk) dk = Object.keys(dw).find((k) => dw[k].districtDefault === true) ?? null;
            return dk;
        };

        if (!districtKey) {
            if (Object.keys(dictDivided).length) {
                const ddKw = lastMatch(allKeywords(dictDivided, (v) => v.dividedDistrictKeywords), addressKey);
                const ddKey = keyForKeyword(dictDivided, ddKw, (v) => v.dividedDistrictKeywords);
                if (ddKey && ddKw) {
                    addressKeyAccented = replaceFromRight(addressKey, ddKw, '', addressKeyAccented);
                    addressKey = replaceFromRight(addressKey, ddKw, '');
                    districtKey = pickFromDivided(ddKey);
                }
            }
        } else if (districtKey in dictDivided) {
            districtKey = pickFromDivided(districtKey);
        }

        const d = districtKey ? dictDistrict[districtKey] : undefined;
        if (districtKey && d) {
            unit.districtKey = districtKey;
            unit.district = d.district;
            unit.shortDistrict = d.districtShort;
            unit.districtType = d.districtType;
            unit.districtCode = d.districtCode;
            unit.latitude = d.districtLat;
            unit.longitude = d.districtLon;
        }

        // Ward
        if (level === 3 && districtKey) {
            restoreHidden();
            const sets = [
                [L.DICT_PROVINCE_DISTRICT_WARD_NO_ACCENTED[provinceKey]?.[districtKey], false],
                [L.DICT_PROVINCE_DISTRICT_WARD_ACCENTED[provinceKey]?.[districtKey], true],
                [L.DICT_PROVINCE_DISTRICT_WARD_SHORT_ACCENTED[provinceKey]?.[districtKey], true],
            ] as const;
            // A ward is written after the street, so the match that ends furthest right wins. Picking the first
            // dictionary that matches is wrong when a street shares a name with a ward of the same district
            // ("Lê Lợi" vs "Xã Nghi Văn"): wards with accent-clashing names live only in the accented dictionary.
            // On a tie the earlier dictionary wins, as before.
            let found: Record<string, WardInfo> | null = null;
            let bestEnd = -1;
            for (const [dict, accented] of sets) {
                if (!dict) continue;
                const text = accented ? addressKeyAccented : addressKey;
                const [kw, k] = findWard(text, dict);
                if (!k || !kw) continue;
                const end = text.lastIndexOf(kw) + kw.length;
                if (end > bestEnd) {
                    bestEnd = end;
                    wardKey = k;
                    wardKeyword = kw;
                    found = dict;
                }
            }
            if (wardKey && found) assignWard(unit, wardKey, found[wardKey]);
        }
    }

    if (keepStreet && (wardKey || (addressKey.split(',').length - 1) >= 3 || (districtKey && SPECIAL_ZONES.includes(districtKey)))) {
        const street = extractStreet(address, addressKey, wardKeyword);
        if (street) unit.street = street;
    }
    return unit;
}

const NEW_PROVINCE_KW = allKeywords(N.DICT_PROVINCE, (v) => v.provinceKeywords);
const NEW_UNIQUE_NO_ACC_KW = allKeywords(N.DICT_UNIQUE_WARD_PROVINCE_NO_ACCENTED, (v) => v.wardKeywords);
const NEW_UNIQUE_ACC_KW = allKeywords(N.DICT_UNIQUE_WARD_PROVINCE_ACCENTED, (v) => v.wardKeywords);

/** Parse an address in the new 34-province format (street, ward, province). */
export function parseFrom2025(rawAddress: string, keepStreet = true, level: 1 | 2 = 2): AdminUnit {
    const unit = emptyUnit();
    const address = unicodeNormalize(rawAddress);
    let addressKey = keyNormalize(address, [',']);
    let addressKeyAccented = keyNormalize(address, [','], false);
    let wardKeyword: string | null = null;
    let wardKey: string | null = null;
    let dictWard: Record<string, WardInfo> | undefined;

    const provinceKeyword = lastMatch(NEW_PROVINCE_KW, addressKey);
    let provinceKey = keyForKeyword(N.DICT_PROVINCE, provinceKeyword, (v) => v.provinceKeywords);
    if (provinceKeyword) {
        addressKeyAccented = replaceFromRight(addressKey, provinceKeyword, '', addressKeyAccented);
        addressKey = replaceFromRight(addressKey, provinceKeyword, '');
    }
    if (!provinceKey) {
        wardKeyword = lastMatch(NEW_UNIQUE_NO_ACC_KW, addressKey);
        wardKey = keyForKeyword(N.DICT_UNIQUE_WARD_PROVINCE_NO_ACCENTED, wardKeyword, (v) => v.wardKeywords);
        provinceKey = wardKey ? N.DICT_UNIQUE_WARD_PROVINCE_NO_ACCENTED[wardKey]?.provinceKey ?? null : null;
        if (provinceKey) dictWard = N.DICT_PROVINCE_WARD_NO_ACCENTED[provinceKey];
    }
    if (!provinceKey) {
        wardKeyword = lastMatch(NEW_UNIQUE_ACC_KW, addressKeyAccented);
        wardKey = keyForKeyword(N.DICT_UNIQUE_WARD_PROVINCE_ACCENTED, wardKeyword, (v) => v.wardKeywords);
        provinceKey = wardKey ? N.DICT_UNIQUE_WARD_PROVINCE_ACCENTED[wardKey]?.provinceKey ?? null : null;
        if (provinceKey) dictWard = N.DICT_PROVINCE_WARD_ACCENTED[provinceKey];
    }
    if (provinceKey) {
        const p = N.DICT_PROVINCE[provinceKey];
        unit.provinceKey = provinceKey;
        unit.province = p.province;
        unit.shortProvince = p.provinceShort;
        unit.provinceCode = p.provinceCode;
        unit.latitude = p.provinceLat;
        unit.longitude = p.provinceLon;
    }

    if (level === 2 && provinceKey) {
        const sets = [
            [N.DICT_PROVINCE_WARD_NO_ACCENTED[provinceKey], false],
            [N.DICT_PROVINCE_WARD_ACCENTED[provinceKey], true],
            [N.DICT_PROVINCE_WARD_SHORT_ACCENTED[provinceKey], true],
        ] as const;
        for (const [dict, accented] of sets) {
            if (wardKey || !dict) continue;
            const [kw, k] = findWard(accented ? addressKeyAccented : addressKey, dict);
            wardKeyword = kw;
            if (k) {
                wardKey = k;
                dictWard = dict;
            }
        }
        if (wardKey && dictWard?.[wardKey]) assignWard(unit, wardKey, dictWard[wardKey]);
    }

    if (keepStreet && (wardKey || (addressKey.split(',').length - 1) >= 2)) {
        const street = extractStreet(address, addressKey, wardKeyword);
        if (street) unit.street = street;
    }
    return unit;
}
