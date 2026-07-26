import { PlatformAccessory } from 'homebridge';
import { VolvoPlatform } from '../platform';
export declare class TankRangeAccessory {
    private readonly platform;
    private readonly accessory;
    private readonly opts;
    private service;
    private range;
    constructor(platform: VolvoPlatform, accessory: PlatformAccessory, opts: {
        pollInterval: number;
        engineDuration: number;
    });
    private poll;
}
//# sourceMappingURL=rangeAccessory.d.ts.map