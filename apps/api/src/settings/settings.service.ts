import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RestaurantSettings } from './restaurant-settings.entity';
import { UpdateSettingsDto } from './dto/settings.dto';

const DEFAULT_WORKING_HOURS = [
  { day: 0, open: '10:00', close: '23:00', isClosed: false },
  { day: 1, open: '10:00', close: '23:00', isClosed: false },
  { day: 2, open: '10:00', close: '23:00', isClosed: false },
  { day: 3, open: '10:00', close: '23:00', isClosed: false },
  { day: 4, open: '10:00', close: '23:00', isClosed: false },
  { day: 5, open: '10:00', close: '23:00', isClosed: false },
  { day: 6, open: '10:00', close: '23:00', isClosed: false },
];

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(RestaurantSettings)
    private settingsRepo: Repository<RestaurantSettings>,
  ) {}

  async get() {
    let settings = await this.settingsRepo.findOne({ where: {} });
    if (!settings) {
      settings = this.settingsRepo.create({
        restaurantName: 'رستوران من',
        workingHours: DEFAULT_WORKING_HOURS,
      });
      settings = await this.settingsRepo.save(settings);
    }
    return settings;
  }

  async update(dto: UpdateSettingsDto) {
    const settings = await this.get();
    Object.assign(settings, dto);
    return this.settingsRepo.save(settings);
  }
}
