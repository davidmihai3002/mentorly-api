import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type {
  MentorshipApplicationQuestionsDto,
  MentorshipApplicationQuestionsResponseDto,
} from './dto/index.js';
import {
  MENTORSHIP_QUESTION_KIND,
  Mentorship,
  MentorshipQuestion,
} from './entities/index.js';

const MENTORSHIP_NOT_FOUND_MESSAGE = 'Mentorship not found.';
const FIRST_APPLICATION_QUESTION_POSITION = 1;

@Injectable()
export class MentorshipQuestionsService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Mentorship)
    private readonly mentorshipsRepository: Repository<Mentorship>,
    @InjectRepository(MentorshipQuestion)
    private readonly mentorshipQuestionsRepository: Repository<MentorshipQuestion>,
  ) {}

  async getApplicationQuestions(
    mentorId: string,
  ): Promise<MentorshipApplicationQuestionsResponseDto> {
    const mentorship = await this.findMentorship(mentorId);
    const applicationQuestions = await this.mentorshipQuestionsRepository.find({
      where: {
        mentorshipId: mentorship.id,
        kind: MENTORSHIP_QUESTION_KIND.APPLICATION,
      },
      order: { position: 'ASC' },
    });
    const questions = applicationQuestions.map(({ prompt }) => prompt);
    return { questions };
  }

  async saveApplicationQuestions(
    mentorId: string,
    applicationQuestions: MentorshipApplicationQuestionsDto,
  ): Promise<void> {
    const mentorship = await this.findMentorship(mentorId);
    const applicationQuestionRows = applicationQuestions.questions.map(
      (prompt, index) => {
        const position = FIRST_APPLICATION_QUESTION_POSITION + index;
        return {
          mentorshipId: mentorship.id,
          kind: MENTORSHIP_QUESTION_KIND.APPLICATION,
          prompt,
          position,
        };
      },
    );
    await this.dataSource.transaction(async (manager) => {
      const mentorshipQuestionsRepository =
        manager.getRepository(MentorshipQuestion);
      await mentorshipQuestionsRepository.delete({
        mentorshipId: mentorship.id,
        kind: MENTORSHIP_QUESTION_KIND.APPLICATION,
      });
      await mentorshipQuestionsRepository.insert(applicationQuestionRows);
    });
  }

  private async findMentorship(mentorId: string): Promise<Mentorship> {
    const mentorship = await this.mentorshipsRepository.findOneBy({
      mentorId,
    });
    if (mentorship === null) {
      throw new NotFoundException(MENTORSHIP_NOT_FOUND_MESSAGE);
    }
    return mentorship;
  }
}
