import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Facility } from '../database/entities/facility.entity';
import { CreateFacilityDto } from './dto/create-facility.dto';
import { UpdateFacilityDto } from './dto/update-facility.dto';

@Injectable()
export class FacilitiesService {
  constructor(
    @InjectRepository(Facility)
    private readonly facilityRepo: Repository<Facility>,
  ) {}

  async findAll(availableOnly = false): Promise<Facility[]> {
    const where = availableOnly ? { isAvailable: true } : {};
    return this.facilityRepo.find({
      where,
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string): Promise<Facility> {
    const facility = await this.facilityRepo.findOne({ where: { id } });
    if (!facility) {
      throw new NotFoundException(`Facility ${id} not found`);
    }
    return facility;
  }

  async create(dto: CreateFacilityDto): Promise<Facility> {
    const facility = this.facilityRepo.create(dto);
    return this.facilityRepo.save(facility);
  }

  async update(id: string, dto: UpdateFacilityDto): Promise<Facility> {
    const facility = await this.findOne(id);
    Object.assign(facility, dto);
    return this.facilityRepo.save(facility);
  }

  async remove(id: string): Promise<void> {
    const facility = await this.findOne(id);
    await this.facilityRepo.remove(facility);
  }
}
