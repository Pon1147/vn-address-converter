// 63-province → 34-province converter ported from vietnamadminunits (MIT, Tran Ngoc Minh Hieu).
// Difference from the Python original: when an old ward was split into several new wards, the Python
// version geocodes the street (ArcGIS) to pick one. This port never calls an external service: it picks
// the dataset's default new ward and returns every candidate so the caller can review it.
import { converterData as C, from2025Data as N } from './data.js';
import { type AdminUnit, formatAddress, parseFrom2025, parseLegacy, SPECIAL_ZONES } from './parser.js';

export interface WardCandidate {
    ward: string | null;
    wardCode: string | null;
    isDefault: boolean;
}

export interface ConversionResult {
    input: string;
    /** 'converted' = province and ward found; 'province_only' = only the province could be converted; 'not_found' = nothing recognised. */
    status: 'converted' | 'province_only' | 'not_found';
    /** True when the old ward was split into several new wards and the default one was chosen. */
    ambiguous: boolean;
    oldAddress: string | null;
    newAddress: string | null;
    old: AdminUnit;
    new: AdminUnit;
    newWardCandidates: WardCandidate[];
}

function lookupNewWard(provinceKey: string, wardKey: string) {
    return (
        N.DICT_PROVINCE_WARD_NO_ACCENTED[provinceKey]?.[wardKey] ??
        N.DICT_PROVINCE_WARD_ACCENTED[provinceKey]?.[wardKey] ??
        N.DICT_PROVINCE_WARD_SHORT_ACCENTED[provinceKey]?.[wardKey] ??
        null
    );
}

function findKeyContaining(dict: Record<string, string[]>, value: string): string | null {
    for (const [k, v] of Object.entries(dict)) if (v.includes(value)) return k;
    return null;
}

export function convertAddress(input: string): ConversionResult {
    const oldUnit = parseLegacy(input, true, 3);
    let newWardKey: string | null = null;
    let ambiguous = false;
    let candidates: WardCandidate[] = [];

    const newProvinceKey = oldUnit.provinceKey ? findKeyContaining(C.DICT_PROVINCE, oldUnit.provinceKey) : null;

    if (newProvinceKey && (oldUnit.wardKey || (oldUnit.districtKey && SPECIAL_ZONES.includes(oldUnit.districtKey)))) {
        const oldKey = `${oldUnit.provinceKey}_${oldUnit.districtKey}_${oldUnit.wardKey ?? ''}`;
        newWardKey = findKeyContaining(C.DICT_PROVINCE_WARD_NO_DIVIDED[newProvinceKey] ?? {}, oldKey);

        if (!newWardKey) {
            const newWards = C.DICT_PROVINCE_WARD_DIVIDED[newProvinceKey]?.[oldKey] ?? [];
            newWardKey = newWards.find((w) => w.isDefaultNewWard)?.newWardKey ?? null;
            if (newWards.length > 1) {
                ambiguous = true;
                candidates = newWards.map((w) => {
                    const info = lookupNewWard(newProvinceKey, w.newWardKey);
                    return { ward: info?.ward ?? w.newWardKey, wardCode: info?.wardCode ?? null, isDefault: w.isDefaultNewWard };
                });
            }
        }
    }

    // Re-parse in the new format, as the original does, so names and codes come from the 34-province dataset.
    // The street is left out of this parse: a street such as "Trần Phú" can look like a new ward name and win.
    const newAddress = [newWardKey, newProvinceKey].filter(Boolean).join(',');
    const newUnit = parseFrom2025(newAddress, false, newWardKey ? 2 : 1);
    if (newUnit.ward && oldUnit.street) newUnit.street = oldUnit.street;

    const status: ConversionResult['status'] = newUnit.ward ? 'converted' : newUnit.province ? 'province_only' : 'not_found';

    return {
        input,
        status,
        ambiguous,
        oldAddress: oldUnit.province ? formatAddress(oldUnit, true) : null,
        newAddress: newUnit.province ? formatAddress(newUnit, false) : null,
        old: oldUnit,
        new: newUnit,
        newWardCandidates: candidates,
    };
}
