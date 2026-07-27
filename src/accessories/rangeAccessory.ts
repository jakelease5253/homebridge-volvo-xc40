import { PlatformAccessory } from 'homebridge';
import { VolvoPlatform } from '../platform';
import { setAccessoryInfo } from './accessoryInfo';

export class TankRangeAccessory {
  private service: ReturnType<PlatformAccessory['addService']>;
  private range = 0; // in display units (km, or mi when imperialUnits is set)

  constructor(
    private readonly platform: VolvoPlatform,
    private readonly accessory: PlatformAccessory,
    private readonly opts: { pollInterval: number; engineDuration: number },
  ) {
    const { Service, Characteristic } = platform;
    const unit = platform.distanceUnit;

    // Tank Range → LightSensor (lux, 0–100,000 fits tank range)
    setAccessoryInfo(platform, accessory, 'Volvo — Tank Range');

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

  private async poll(): Promise<void> {
    const { Characteristic } = this.platform;
    try {
      const stats = await this.platform.getCachedStatistics();
      const km = stats.distanceToEmptyTank;

      if (km !== undefined) {
        this.range = this.platform.toDisplayDistance(km);
        this.service.updateCharacteristic(Characteristic.CurrentAmbientLightLevel, Math.max(0.0001, this.range));
        this.platform.dbg(`Tank range: ${this.range} ${this.platform.distanceUnit}`);
      }
    } catch (err) {
      this.platform.log.warn('Tank range poll failed:', (err as Error).message);
    }
  }
}
