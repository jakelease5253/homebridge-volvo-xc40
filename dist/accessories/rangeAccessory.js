"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TankRangeAccessory = void 0;
const accessoryInfo_1 = require("./accessoryInfo");
class TankRangeAccessory {
    constructor(platform, accessory, opts) {
        this.platform = platform;
        this.accessory = accessory;
        this.opts = opts;
        this.range = 0; // in display units (km, or mi when imperialUnits is set)
        const { Service, Characteristic } = platform;
        const unit = platform.distanceUnit;
        // Tank Range → LightSensor (lux, 0–100,000 fits tank range)
        (0, accessoryInfo_1.setAccessoryInfo)(platform, accessory, 'Volvo — Tank Range');
        this.service = accessory.getService(Service.LightSensor)
            || accessory.addService(Service.LightSensor, `Tank Range ${unit}`, 'tank');
        this.service.addOptionalCharacteristic(Characteristic.ConfiguredName);
        this.service.setCharacteristic(Characteristic.Name, `Tank Range ${unit}`);
        this.service.setCharacteristic(Characteristic.ConfiguredName, `Tank Range ${unit}`);
        this.service.getCharacteristic(Characteristic.CurrentAmbientLightLevel)
            .onGet(() => Math.max(0.0001, this.range));
        platform.registerPoll(() => this.poll());
        this.poll();
        setInterval(() => this.poll(), opts.pollInterval);
    }
    async poll() {
        const { Characteristic } = this.platform;
        try {
            const stats = await this.platform.getCachedStatistics();
            const km = stats.distanceToEmptyTank;
            if (km !== undefined) {
                this.range = this.platform.toDisplayDistance(km);
                this.service.updateCharacteristic(Characteristic.CurrentAmbientLightLevel, Math.max(0.0001, this.range));
                this.platform.dbg(`Tank range: ${this.range} ${this.platform.distanceUnit}`);
            }
        }
        catch (err) {
            this.platform.log.warn('Tank range poll failed:', err.message);
        }
    }
}
exports.TankRangeAccessory = TankRangeAccessory;
//# sourceMappingURL=rangeAccessory.js.map