import { Actor, log } from 'apify';
import { convertAddress, type ConversionResult } from './lib/converter.js';

interface Input {
    addresses?: string[];
    maxAddresses?: number;
}

const EVENT = 'address-converted';

function toRow(r: ConversionResult) {
    return {
        input: r.input,
        status: r.status,
        ambiguous: r.ambiguous,
        newAddress: r.newAddress,
        street: r.new.street ?? r.old.street,
        newWard: r.new.ward,
        newWardCode: r.new.wardCode,
        newProvince: r.new.province,
        newProvinceCode: r.new.provinceCode,
        oldAddress: r.oldAddress,
        oldWard: r.old.ward,
        oldDistrict: r.old.district,
        oldProvince: r.old.province,
        newWardCandidates: r.newWardCandidates.map((c) => c.ward).join(' | ') || null,
        latitude: r.new.latitude,
        longitude: r.new.longitude,
    };
}

await Actor.init();

const input = (await Actor.getInput<Input>()) ?? {};
const addresses = (input.addresses ?? []).map((a) => String(a ?? '').trim()).filter(Boolean);
const max = input.maxAddresses && input.maxAddresses > 0 ? input.maxAddresses : addresses.length;
const batch = addresses.slice(0, max);

if (batch.length === 0) {
    await Actor.fail('No addresses given. Put one old-format address per line in the "addresses" field.');
}

let converted = 0;
let charged = 0;
let stoppedByBudget = false;

for (const address of batch) {
    const result = convertAddress(address);
    // Only fully converted addresses are charged: province_only and not_found are free.
    const billable = result.status === 'converted';
    const row = toRow(result);
    if (result.status === 'converted') converted++;
    if (!billable) {
        await Actor.pushData(row);
        continue;
    }
    const res = await Actor.pushData(row, EVENT);
    charged += res?.chargedCount ?? 0;
    if (res?.eventChargeLimitReached) {
        stoppedByBudget = true;
        break;
    }
}

const msg = `Processed ${batch.length} address(es): ${converted} fully converted.` +
    (stoppedByBudget ? ' Stopped early: the run reached your maximum cost.' : '');
log.info(msg, { charged });
await Actor.setStatusMessage(msg, { isStatusMessageTerminal: true });
await Actor.exit();
