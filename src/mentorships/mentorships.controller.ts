import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  JwtAuthGuard,
  Roles,
  RolesGuard,
  type AuthenticatedUser,
} from '../auth/index.js';
import { USER_ROLE } from '../users/index.js';
import {
  MentorshipApplicationQuestionsDto,
  MentorshipDetailsDto,
  MentorshipPricesDto,
  type MentorshipApplicationQuestionsResponseDto,
  type MentorshipResponseDto,
} from './dto/index.js';
import { MentorshipQuestionsService } from './mentorship-questions.service.js';
import { MentorshipsService } from './mentorships.service.js';

@Controller('mentorship')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles([USER_ROLE.MENTOR])
export class MentorshipsController {
  constructor(
    private readonly mentorshipsService: MentorshipsService,
    private readonly mentorshipQuestionsService: MentorshipQuestionsService,
  ) {}

  @Get()
  async getMentorship(
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<MentorshipResponseDto> {
    const mentorship = await this.mentorshipsService.getMentorship(
      currentUser.id,
    );
    return mentorship;
  }

  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  async saveMentorshipDetails(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() mentorshipDetails: MentorshipDetailsDto,
  ): Promise<void> {
    await this.mentorshipsService.saveMentorshipDetails(
      currentUser.id,
      mentorshipDetails,
    );
  }

  @Put('prices')
  @HttpCode(HttpStatus.NO_CONTENT)
  async saveMentorshipPrices(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() mentorshipPrices: MentorshipPricesDto,
  ): Promise<void> {
    await this.mentorshipsService.saveMentorshipPrices(
      currentUser.id,
      mentorshipPrices,
    );
  }

  @Post('publish')
  @HttpCode(HttpStatus.NO_CONTENT)
  async publishMentorship(
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    await this.mentorshipsService.publishMentorship(currentUser.id);
  }

  @Post('unpublish')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unpublishMentorship(
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<void> {
    await this.mentorshipsService.unpublishMentorship(currentUser.id);
  }

  @Get('application-questions')
  async getApplicationQuestions(
    @CurrentUser() currentUser: AuthenticatedUser,
  ): Promise<MentorshipApplicationQuestionsResponseDto> {
    const applicationQuestions =
      await this.mentorshipQuestionsService.getApplicationQuestions(
        currentUser.id,
      );
    return applicationQuestions;
  }

  @Put('application-questions')
  @HttpCode(HttpStatus.NO_CONTENT)
  async saveApplicationQuestions(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() applicationQuestions: MentorshipApplicationQuestionsDto,
  ): Promise<void> {
    await this.mentorshipQuestionsService.saveApplicationQuestions(
      currentUser.id,
      applicationQuestions,
    );
  }
}
