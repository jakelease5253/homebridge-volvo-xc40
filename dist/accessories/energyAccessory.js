"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnergyAccessory = void 0;
const accessoryInfo_1 = require("./accessoryInfo");
class EnergyAccessory {
    constructor(platform, accessory, opts) {
        this.platform = platform;
        this.accessory = accessory;
        this.opts = opts;
        this.fuelService = null;
        // Range sub-service — only used when rangeStandalone === false (combined view)
        this.tankRangeService = null;
        this.fuelLevel = 100;
        this.tankRange = 1;
        const { Service, Characteristic } = platform;
        this.tankCapacity = platform.config.tankCapacityLiters ?? 70;
        (0, accessoryInfo_1.setAccessoryInfo)(platform, accessory, 'Volvo — Fuel');
        // Remove legacy unsubtyped Battery service left by the old FuelAccessory
        const legacyBattery = accessory.getService(Service.Battery);
        if (legacyBattery && !legacyBattery.subtype)
            accessory.removeService(legacyBattery);
        // Remove all EV/charging services from earlier versions — this fork is petrol-only
        const evLegacy = [
            { uuid: Service.Battery.UUID, subtype: 'ev' },
            { uuid: Service.HumiditySensor.UUID, subtype: 'ev-charge' },
            { uuid: Service.HumiditySensor.UUID, subtype: 'charge-target' },
            { uuid: Service.ContactSensor.UUID, subtype: 'charger-connected' },
            { uuid: Service.LightSensor.UUID, subtype: 'charging-eta' },
            { uuid: Service.LightSensor.UUID, subtype: 'ev-range' },
            { uuid: Service.TemperatureSensor.UUID, subtype: 'ev-range' },
        ];
        for (const { uuid, subtype } of evLegacy) {
            const svc = accessory.services.find(s => s.UUID === uuid && s.subtype === subtype);
            if (svc) {
                platform.log.info(`Removing EV service '${subtype}' — EV features are not supported by this fork`);
                accessory.removeService(svc);
            }
        }
        const standalone = platform.config.rangeStandalone !== false;
        const showRange = platform.config.showRange !== false;
        // When switching to standalone mode, remove any cached LightSensor range sub-service
        if (standalone) {
            const legacy = accessory.services.find(s => s.UUID === Service.LightSensor.UUID && s.subtype === 'tank-range');
            if (legacy) {
                platform.log.info("Range sensor 'tank-range' moved to standalone tile — removing from Fuel tile");
                accessory.removeService(legacy);
            }
        }
        if (platform.config.showFuel !== false) {
            this.fuelService = accessory.services.find(s => s.subtype === 'fuel' && s.UUID === Service.HumiditySensor.UUID)
                || accessory.addService(Service.HumiditySensor, 'Fuel Level', 'fuel');
            this.fuelService.addOptionalCharacteristic(Characteristic.ConfiguredName);
            this.fuelService.setCharacteristic(Characteristic.Name, 'Fuel Level');
            this.fuelService.setCharacteristic(Characteristic.ConfiguredName, 'Fuel Level');
            this.fuelService.getCharacteristic(Characteristic.CurrentRelativeHumidity)
                .onGet(() => this.fuelLevel);
            // Combined view: Tank Range as sub-service inside this tile
            if (showRange && !standalone) {
                this.tankRangeService = accessory.services.find(s => s.subtype === 'tank-range' && s.UUID === Service.LightSensor.UUID)
                    || accessory.addService(Service.LightSensor, `Tank Range ${platform.distanceUnit}`, 'tank-range');
                this.tankRangeService.addOptionalCharacteristic(Characteristic.ConfiguredName);
                this.tankRangeService.setCharacteristic(Characteristic.Name, `Tank Range ${platform.distanceUnit}`);
                this.tankRangeService.setCharacteristic(Characteristic.ConfiguredName, `Tank Range ${platform.distanceUnit}`);
                this.tankRangeService.getCharacteristic(Characteristic.CurrentAmbientLightLevel)
                    .onGet(() => Math.max(0.0001, this.tankRange));
            }
            else {
                // Remove if switching back to standalone
                const svc = accessory.services.find(s => s.subtype === 'tank-range' && s.UUID === Service.LightSensor.UUID);
                if (svc)
                    accessory.removeService(svc);
            }
        }
        platform.registerPoll(() => this.poll());
        this.poll();
        setInterval(() => this.poll(), opts.pollInterval);
    }
    async poll() {
        const { Characteristic } = this.platform;
        if (this.fuelService) {
            try {
                const data = await this.platform.api.getFuel();
                const litres = data.fuelAmountLevel !== undefined
                    ? (data.fuelAmountLevel / 100) * this.tankCapacity
                    : data.fuelAmount;
                if (litres !== undefined) {
                    this.fuelLevel = Math.min(100, Math.round((litres / this.tankCapacity) * 100));
                    this.fuelService.updateCharacteristic(Characteristic.CurrentRelativeHumidity, this.fuelLevel);
                    this.platform.dbg(`Fuel poll: ${this.fuelLevel}% (${data.fuelAmount}L / ${this.tankCapacity}L tank)`);
                }
            }
            catch (err) {
                this.platform.log.warn('Fuel poll failed:', err.message);
            }
        }
        // Range poll — only in combined (non-standalone) mode
        if (this.tankRangeService) {
            try {
                const stats = await this.platform.getCachedStatistics();
                if (stats.distanceToEmptyTank !== undefined) {
                    this.tankRange = this.platform.toDisplayDistance(stats.distanceToEmptyTank);
                    this.tankRangeService.updateCharacteristic(Characteristic.CurrentAmbientLightLevel, Math.max(0.0001, this.tankRange));
                    this.platform.dbg(`Tank range: ${this.tankRange} ${this.platform.distanceUnit}`);
                }
            }
            catch (err) {
                this.platform.log.warn('Range poll failed:', err.message);
            }
        }
    }
}
exports.EnergyAccessory = EnergyAccessory;
//# sourceMappingURL=energyAccessory.js.map