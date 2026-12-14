import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/index.js';
import {
  AvailabilitySlot,
  Mentorship,
  MentorshipQuestion,
} from './entities/index.js';
import { MentorshipQuestionsService } from './mentorship-questions.service.js';
import { MentorshipsController } from './mentorships.controller.js';
import { MentorshipsService } from './mentorships.service.js';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([
      Mentorship,
      AvailabilitySlot,
      MentorshipQuestion,
    ]),
  ],
  controllers: [MentorshipsController],
  providers: [MentorshipsService, MentorshipQuestionsService],
})
export class MentorshipsModule {}
