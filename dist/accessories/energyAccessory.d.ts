import { PlatformAccessory } from 'homebridge';
import { VolvoPlatform } from '../platform';
export declare class EnergyAccessory {
    private readonly platform;
    private readonly accessory;
    private readonly opts;
    private fuelService;
    private tankRangeService;
    private fuelLevel;
    private tankRange;
    private readonly tankCapacity;
    constructor(platform: VolvoPlatform, accessory: PlatformAccessory, opts: {
        pollInterval: number;
        engineDuration: number;
    });
    private poll;
}
//# sourceMappingURL=energyAccessory.d.ts.map