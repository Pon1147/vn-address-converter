// Loads the administrative-unit datasets from vietnamadminunits (MIT, Tran Ngoc Minh Hieu).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');

function load<T>(name: string): T {
    return JSON.parse(readFileSync(join(DATA_DIR, name), 'utf8')) as T;
}

export interface ProvinceInfo {
    provinceKeywords: string[];
    province: string;
    provinceShort: string;
    provinceLat: number;
    provinceLon: number;
    provinceCode: string;
}

export interface DistrictInfo {
    districtKeywords: string[];
    district: string;
    districtType: string;
    districtShort: string;
    districtLat: number;
    districtLon: number;
    districtCode: string;
}

export interface WardInfo {
    wardKeywords: string[];
    ward: string;
    wardShort: string;
    wardType: string;
    wardLat: number;
    wardLon: number;
    wardCode: string;
}

export interface DividedDistrict {
    dividedDistrictKeywords: string[];
    districts: Record<string, { wardKeywords: string[]; districtDefault: boolean }>;
}

export interface LegacyData {
    DICT_PROVINCE: Record<string, ProvinceInfo>;
    DICT_PROVINCE_DISTRICT: Record<string, Record<string, DistrictInfo>>;
    DICT_UNIQUE_DISTRICT_PROVINCE: Record<string, { districtKeywords: string[]; provinceKey: string }>;
    DICT_PROVINCE_DISTRICT_WARD_NO_ACCENTED: Record<string, Record<string, Record<string, WardInfo>>>;
    DICT_PROVINCE_DISTRICT_WARD_ACCENTED: Record<string, Record<string, Record<string, WardInfo>>>;
    DICT_PROVINCE_DISTRICT_WARD_SHORT_ACCENTED: Record<string, Record<string, Record<string, WardInfo>>>;
    DICT_PROVINCE_DISTRICT_DIVIDED: Record<string, Record<string, DividedDistrict>>;
}

export interface From2025Data {
    DICT_PROVINCE: Record<string, ProvinceInfo>;
    DICT_PROVINCE_WARD_NO_ACCENTED: Record<string, Record<string, WardInfo>>;
    DICT_PROVINCE_WARD_ACCENTED: Record<string, Record<string, WardInfo>>;
    DICT_UNIQUE_WARD_PROVINCE_NO_ACCENTED: Record<string, { wardKeywords: string[]; provinceKey: string }>;
    DICT_UNIQUE_WARD_PROVINCE_ACCENTED: Record<string, { wardKeywords: string[]; provinceKey: string }>;
    DICT_PROVINCE_WARD_SHORT_ACCENTED: Record<string, Record<string, WardInfo>>;
}

export interface DividedWardCandidate {
    newWardKey: string;
    isDefaultNewWard: boolean;
    newWardLat: number;
    newWardLon: number;
    newWardAreaKm2: number;
}

export interface ConverterData {
    DICT_PROVINCE: Record<string, string[]>;
    DICT_PROVINCE_WARD_NO_DIVIDED: Record<string, Record<string, string[]>>;
    DICT_PROVINCE_WARD_DIVIDED: Record<string, Record<string, DividedWardCandidate[]>>;
}

export const legacyData = load<LegacyData>('parser_legacy.json');
export const from2025Data = load<From2025Data>('parser_from_2025.json');
export const converterData = load<ConverterData>('converter_2025.json');
