import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/index.js';
import { EnrolmentsModule } from '../enrolments/index.js';
import { FilesModule } from '../files/index.js';
import { MentorProfileService } from './mentor-profile.service.js';
import { SearchController } from './search.controller.js';
import { SearchService } from './search.service.js';

@Module({
  imports: [AuthModule, EnrolmentsModule, FilesModule],
  controllers: [SearchController],
  providers: [SearchService, MentorProfileService],
})
export class SearchModule {}
