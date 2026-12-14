import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from '../auth/index.js';
import { PageQueryDto } from '../common/index.js';
import { USER_ROLE } from '../users/index.js';
import {
  MentorSearchQueryDto,
  type MentorProfileResponseDto,
  type MentorReviewsResponseDto,
  type MentorSearchItemDto,
  type MentorSearchResponseDto,
} from './dto/index.js';
import { MentorProfileService } from './mentor-profile.service.js';
import { SearchService } from './search.service.js';

@Controller('mentors')
export class SearchController {
  constructor(
    private readonly searchService: SearchService,
    private readonly mentorProfileService: MentorProfileService,
  ) {}

  @Get()
  async searchMentors(
    @Query() query: MentorSearchQueryDto,
  ): Promise<MentorSearchResponseDto> {
    const mentorsPage = await this.searchService.searchMentors(query);
    return mentorsPage;
  }

  @Get('recommendations')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles([USER_ROLE.MENTEE])
  async findRecommendedMentors(
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<MentorSearchItemDto[]> {
    const recommendedMentors = await this.searchService.findRecommendedMentors(
      currentUser.id,
    );
    return recommendedMentors;
  }

  @Get(':mentorId')
  async getMentorProfile(
    @Param('mentorId', ParseUUIDPipe) mentorId: string,
  ): Promise<MentorProfileResponseDto> {
    const mentorProfile =
      await this.mentorProfileService.getMentorProfile(mentorId);
    return mentorProfile;
  }

  @Get(':mentorId/reviews')
  async findMentorReviews(
    @Param('mentorId', ParseUUIDPipe) mentorId: string,
    @Query() query: PageQueryDto,
  ): Promise<MentorReviewsResponseDto> {
    const mentorReviews = await this.mentorProfileService.findMentorReviews(
      mentorId,
      query,
    );
    return mentorReviews;
  }
}
