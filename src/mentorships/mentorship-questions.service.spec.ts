import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, type Repository } from 'typeorm';
import type { MentorshipApplicationQuestionsDto } from './dto/index.js';
import { Mentorship, MentorshipQuestion } from './entities/index.js';
import { MentorshipQuestionsService } from './mentorship-questions.service.js';

const MENTOR_ID = '3f6a1c9e-2b4d-4e8f-9a7c-5d1e0b2c4a68';
const MENTORSHIP_ID = '8c2e4a6f-1d3b-4f5a-9e7c-0b2d4f6a8c1e';
const MENTORSHIP_NOT_FOUND = new NotFoundException('Mentorship not found.');

const applicationQuestions = {
  questions: [
    'What have you built with JavaScript so far?',
    'Which goal do you want to reach in the next three months?',
    'How many hours a week can you practise between sessions?',
  ],
} satisfies MentorshipApplicationQuestionsDto;

const buildMentorship = (): Mentorship =>
  Object.assign(new Mentorship(), {
    id: MENTORSHIP_ID,
    mentorId: MENTOR_ID,
    description: 'Weekly code reviews and a backend project built together.',
    conditions: null,
    minKnowledge: null,
    isSponsored: false,
    perSessionPriceBani: 15000,
    monthlyPriceBani: null,
    monthlySessionsCount: null,
    publishedAt: null,
  });

const buildApplicationQuestion = (
  changes: Partial<MentorshipQuestion>,
): MentorshipQuestion =>
  Object.assign(new MentorshipQuestion(), {
    mentorshipId: MENTORSHIP_ID,
    kind: 'APPLICATION',
    ...changes,
  });

describe('MentorshipQuestionsService', () => {
  const mentorshipsRepository = {
    findOneBy: vi.fn<Repository<Mentorship>['findOneBy']>(),
  };
  const mentorshipQuestionsRepository = {
    find: vi.fn<Repository<MentorshipQuestion>['find']>(),
  };
  const deleteMentorshipQuestions =
    vi.fn<Repository<MentorshipQuestion>['delete']>();
  const insertMentorshipQuestions =
    vi.fn<Repository<MentorshipQuestion>['insert']>();
  const transactionRepositories = new Map<unknown, object>([
    [
      MentorshipQuestion,
      { delete: deleteMentorshipQuestions, insert: insertMentorshipQuestions },
    ],
  ]);
  const manager = {
    getRepository: (entity: unknown) => transactionRepositories.get(entity),
  };
  const dataSource = {
    transaction: vi.fn(
      (work: (entityManager: typeof manager) => Promise<void>) => work(manager),
    ),
  };
  let mentorshipQuestionsService: MentorshipQuestionsService;

  beforeEach(async () => {
    vi.resetAllMocks();
    const testingModule = await Test.createTestingModule({
      providers: [
        MentorshipQuestionsService,
        { provide: DataSource, useValue: dataSource },
        {
          provide: getRepositoryToken(Mentorship),
          useValue: mentorshipsRepository,
        },
        {
          provide: getRepositoryToken(MentorshipQuestion),
          useValue: mentorshipQuestionsRepository,
        },
      ],
    }).compile();

    mentorshipQuestionsService = testingModule.get(MentorshipQuestionsService);
  });

  describe('getApplicationQuestions', () => {
    it('rejects a mentor without a mentorship with 404', async () => {
      mentorshipsRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(
        mentorshipQuestionsService.getApplicationQuestions(MENTOR_ID),
      ).rejects.toThrow(MENTORSHIP_NOT_FOUND);
      expect(mentorshipsRepository.findOneBy).toHaveBeenCalledExactlyOnceWith({
        mentorId: MENTOR_ID,
      });
      expect(mentorshipQuestionsRepository.find).not.toHaveBeenCalled();
    });

    it('returns the prompts of the application questions of the mentorship in position order', async () => {
      mentorshipsRepository.findOneBy.mockResolvedValueOnce(buildMentorship());
      mentorshipQuestionsRepository.find.mockResolvedValueOnce([
        buildApplicationQuestion({
          id: '4c6e8a0b-2d4f-4b6c-8e0a-3f5b7d9c1e2a',
          prompt: 'What have you built with JavaScript so far?',
          position: 1,
        }),
        buildApplicationQuestion({
          id: '7e9a1c3d-5f7b-4d9e-a1c3-6b8d0f2a4c5e',
          prompt: 'Which goal do you want to reach in the next three months?',
          position: 2,
        }),
      ]);

      await expect(
        mentorshipQuestionsService.getApplicationQuestions(MENTOR_ID),
      ).resolves.toStrictEqual({
        questions: [
          'What have you built with JavaScript so far?',
          'Which goal do you want to reach in the next three months?',
        ],
      });
      expect(
        mentorshipQuestionsRepository.find,
      ).toHaveBeenCalledExactlyOnceWith({
        where: { mentorshipId: MENTORSHIP_ID, kind: 'APPLICATION' },
        order: { position: 'ASC' },
      });
    });
  });

  describe('saveApplicationQuestions', () => {
    it('rejects a mentor without a mentorship with 404 and writes nothing', async () => {
      mentorshipsRepository.findOneBy.mockResolvedValueOnce(null);

      await expect(
        mentorshipQuestionsService.saveApplicationQuestions(
          MENTOR_ID,
          applicationQuestions,
        ),
      ).rejects.toThrow(MENTORSHIP_NOT_FOUND);
      expect(mentorshipsRepository.findOneBy).toHaveBeenCalledExactlyOnceWith({
        mentorId: MENTOR_ID,
      });
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });

    it('replaces the application questions of the mentorship with their positions in the given order in one transaction', async () => {
      mentorshipsRepository.findOneBy.mockResolvedValueOnce(buildMentorship());

      await mentorshipQuestionsService.saveApplicationQuestions(
        MENTOR_ID,
        applicationQuestions,
      );

      expect(dataSource.transaction).toHaveBeenCalledOnce();
      expect(deleteMentorshipQuestions).toHaveBeenCalledExactlyOnceWith({
        mentorshipId: MENTORSHIP_ID,
        kind: 'APPLICATION',
      });
      expect(insertMentorshipQuestions).toHaveBeenCalledExactlyOnceWith([
        {
          mentorshipId: MENTORSHIP_ID,
          kind: 'APPLICATION',
          prompt: 'What have you built with JavaScript so far?',
          position: 1,
        },
        {
          mentorshipId: MENTORSHIP_ID,
          kind: 'APPLICATION',
          prompt: 'Which goal do you want to reach in the next three months?',
          position: 2,
        },
        {
          mentorshipId: MENTORSHIP_ID,
          kind: 'APPLICATION',
          prompt: 'How many hours a week can you practise between sessions?',
          position: 3,
        },
      ]);
      const [deleteOrder] = deleteMentorshipQuestions.mock.invocationCallOrder;
      const [insertOrder] = insertMentorshipQuestions.mock.invocationCallOrder;
      expect(deleteOrder).toBeLessThan(insertOrder);
    });

    it('deletes the old application questions and inserts no rows for an empty list', async () => {
      mentorshipsRepository.findOneBy.mockResolvedValueOnce(buildMentorship());

      await mentorshipQuestionsService.saveApplicationQuestions(MENTOR_ID, {
        questions: [],
      });

      expect(dataSource.transaction).toHaveBeenCalledOnce();
      expect(deleteMentorshipQuestions).toHaveBeenCalledExactlyOnceWith({
        mentorshipId: MENTORSHIP_ID,
        kind: 'APPLICATION',
      });
      expect(insertMentorshipQuestions).toHaveBeenCalledExactlyOnceWith([]);
    });
  });
});
