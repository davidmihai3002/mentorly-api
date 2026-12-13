import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  DataSource,
  type ObjectLiteral,
  type SelectQueryBuilder,
} from 'typeorm';
import { EnrolmentsService } from '../enrolments/index.js';
import { FilesService } from '../files/index.js';
import { MentorProfileService } from './mentor-profile.service.js';

type MentorsQueryBuilder = SelectQueryBuilder<ObjectLiteral>;

const MIHAI_ID = '4c1e7a9b-2d5f-4b8e-9a3c-6f0d2e8b1a74';
const BIANCA_ID = '7e2b9d4a-6c1f-4a3e-8b5d-0f9c3a7e2d16';
const AVATAR_STORAGE_KEY = `${MIHAI_ID}/3a6c9e1b-5d8f-4b2a-9c7e-1d4f7a0c3e95`;
const SIGNED_PHOTO_URL =
  'https://storage.example.com/mentorly-uploads/signed-photo';
const REVIEWED_AT = new Date('2026-11-28T16:20:00.000Z');
const MENTOR_NOT_FOUND = new NotFoundException('Mentor not found.');
const PUBLIC_MENTOR_JOINS = [
  ['users', 'account', 'account.id = profile.user_id'],
  ['mentorships', 'mentorship', 'mentorship.mentor_id = profile.user_id'],
];
const PUBLIC_MENTOR_CONDITIONS = [
  ['account.deleted_at IS NULL'],
  ['mentorship.published_at IS NOT NULL'],
];

const highlights = {
  workplaces: ['Nordwave Software', 'Brightpath Media'],
  achievements: ['Grew organic sign-ups threefold in one year'],
  certifications: ['Google Ads Search Certification'],
};

const fullMentorProfileRow = {
  mentorId: MIHAI_ID,
  firstName: 'Mihai',
  lastName: 'Popescu',
  avatarStorageKey: AVATAR_STORAGE_KEY,
  domainName: 'Marketing',
  bio: 'Growth marketer with ten years in B2B software.',
  storedHighlights: highlights,
  description:
    'Weekly sessions on campaign planning, analytics and positioning.',
  conditions: 'Come to each session with one concrete question.',
  minKnowledge: 'Basic understanding of social media advertising.',
  perSessionPriceBani: 15000,
  monthlyPriceBani: 50000,
  monthlySessionsCount: 4,
  capacity: 5,
  rating: 4.75,
  statsReviewCount: 8,
  communicationRating: 4.9,
  expertiseRating: 4.8,
  punctualityRating: 4.5,
  impactRating: 4.6,
  hasTest: true,
  sponsorName: null,
};

const bareMentorProfileRow = {
  mentorId: BIANCA_ID,
  firstName: 'Bianca',
  lastName: 'Pavel',
  avatarStorageKey: null,
  domainName: null,
  bio: null,
  storedHighlights: {},
  description: 'Portfolio reviews and career guidance for junior designers.',
  conditions: null,
  minKnowledge: null,
  perSessionPriceBani: null,
  monthlyPriceBani: null,
  monthlySessionsCount: null,
  capacity: null,
  rating: null,
  statsReviewCount: null,
  communicationRating: null,
  expertiseRating: null,
  punctualityRating: null,
  impactRating: null,
  hasTest: false,
  sponsorName: 'Brightpath Media',
};

const availabilitySlots = [
  { dayOfWeek: 1, startTime: '18:00:00', endTime: '20:00:00' },
  { dayOfWeek: 3, startTime: '09:30:00', endTime: '11:00:00' },
];

const socialLinks = [
  {
    platform: 'LINKEDIN',
    url: 'https://www.linkedin.com/in/mihai-popescu-marketing',
  },
  { platform: 'WEBSITE', url: 'https://mihaipopescu.ro' },
];

const reviewRow = {
  authorFirstName: 'Andreea',
  authorLastName: 'Ionescu',
  createdAt: REVIEWED_AT,
  overallScore: 4.75,
  communicationStars: 5,
  communicationText: 'Explains every idea clearly and checks I understood.',
  expertiseStars: 5,
  expertiseText: 'Knows paid social campaigns in real depth.',
  punctualityStars: 4,
  punctualityText: 'Started two sessions a few minutes late.',
  impactStars: 5,
  impactText: 'I launched my first campaign after three sessions.',
};

const createQueryBuilderMock = () => ({
  from: vi.fn<MentorsQueryBuilder['from']>().mockReturnThis(),
  innerJoin: vi.fn<MentorsQueryBuilder['innerJoin']>().mockReturnThis(),
  leftJoin: vi.fn<MentorsQueryBuilder['leftJoin']>().mockReturnThis(),
  where: vi.fn<MentorsQueryBuilder['where']>().mockReturnThis(),
  andWhere: vi.fn<MentorsQueryBuilder['andWhere']>().mockReturnThis(),
  select: vi.fn<MentorsQueryBuilder['select']>().mockReturnThis(),
  addSelect: vi.fn<MentorsQueryBuilder['addSelect']>().mockReturnThis(),
  orderBy: vi.fn<MentorsQueryBuilder['orderBy']>().mockReturnThis(),
  addOrderBy: vi.fn<MentorsQueryBuilder['addOrderBy']>().mockReturnThis(),
  offset: vi.fn<MentorsQueryBuilder['offset']>().mockReturnThis(),
  limit: vi.fn<MentorsQueryBuilder['limit']>().mockReturnThis(),
  getRawOne: vi.fn<MentorsQueryBuilder['getRawOne']>(),
  getRawMany: vi.fn<MentorsQueryBuilder['getRawMany']>(),
});

type QueryBuilderMock = ReturnType<typeof createQueryBuilderMock>;

describe('MentorProfileService', () => {
  const dataSource = {
    createQueryBuilder: vi.fn<() => QueryBuilderMock>(),
  };
  const filesService = {
    createDownloadUrl: vi.fn<FilesService['createDownloadUrl']>(),
  };
  const enrolmentsService = {
    countActiveByMentor: vi.fn<EnrolmentsService['countActiveByMentor']>(),
  };
  let mentorProfileService: MentorProfileService;

  const queueQueryBuilders = (): QueryBuilderMock[] => {
    const queryBuilders = [
      createQueryBuilderMock(),
      createQueryBuilderMock(),
      createQueryBuilderMock(),
    ];
    for (const queryBuilder of queryBuilders) {
      dataSource.createQueryBuilder.mockReturnValueOnce(queryBuilder);
    }
    return queryBuilders;
  };

  const expectPublicMentorQuery = (
    queryBuilder: QueryBuilderMock,
    mentorId: string,
  ): void => {
    expect(queryBuilder.from).toHaveBeenCalledExactlyOnceWith(
      'mentor_profiles',
      'profile',
    );
    expect(queryBuilder.innerJoin.mock.calls).toStrictEqual(
      PUBLIC_MENTOR_JOINS,
    );
    expect(queryBuilder.where).toHaveBeenCalledExactlyOnceWith(
      'profile.status = :approvedStatus',
      { approvedStatus: 'APPROVED' },
    );
    expect(queryBuilder.andWhere.mock.calls).toStrictEqual([
      ...PUBLIC_MENTOR_CONDITIONS,
      ['profile.user_id = :mentorId', { mentorId }],
    ]);
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const testingModule = await Test.createTestingModule({
      providers: [
        MentorProfileService,
        { provide: DataSource, useValue: dataSource },
        { provide: FilesService, useValue: filesService },
        { provide: EnrolmentsService, useValue: enrolmentsService },
      ],
    }).compile();

    mentorProfileService = testingModule.get(MentorProfileService);
  });

  describe('getMentorProfile', () => {
    let profileQueryBuilder: QueryBuilderMock;
    let slotsQueryBuilder: QueryBuilderMock;
    let socialLinksQueryBuilder: QueryBuilderMock;

    const returnFullMentor = (): void => {
      profileQueryBuilder.getRawOne.mockResolvedValueOnce(fullMentorProfileRow);
      slotsQueryBuilder.getRawMany.mockResolvedValueOnce(availabilitySlots);
      socialLinksQueryBuilder.getRawMany.mockResolvedValueOnce(socialLinks);
      enrolmentsService.countActiveByMentor.mockResolvedValueOnce(3);
      filesService.createDownloadUrl.mockResolvedValueOnce(SIGNED_PHOTO_URL);
    };

    const returnBareMentor = (): void => {
      profileQueryBuilder.getRawOne.mockResolvedValueOnce(bareMentorProfileRow);
      slotsQueryBuilder.getRawMany.mockResolvedValueOnce([]);
      socialLinksQueryBuilder.getRawMany.mockResolvedValueOnce([]);
      enrolmentsService.countActiveByMentor.mockResolvedValueOnce(0);
    };

    beforeEach(() => {
      [profileQueryBuilder, slotsQueryBuilder, socialLinksQueryBuilder] =
        queueQueryBuilders();
    });

    it('reads only an approved mentor with a published mentorship and an account that is not deleted, by mentor id', async () => {
      returnBareMentor();

      await mentorProfileService.getMentorProfile(BIANCA_ID);

      expectPublicMentorQuery(profileQueryBuilder, BIANCA_ID);
    });

    it('throws NotFoundException for a mentor that is not public and reads nothing else', async () => {
      profileQueryBuilder.getRawOne.mockResolvedValueOnce(undefined);

      await expect(
        mentorProfileService.getMentorProfile(MIHAI_ID),
      ).rejects.toThrow(MENTOR_NOT_FOUND);
      expect(dataSource.createQueryBuilder).toHaveBeenCalledOnce();
      expect(enrolmentsService.countActiveByMentor).not.toHaveBeenCalled();
      expect(filesService.createDownloadUrl).not.toHaveBeenCalled();
    });

    it('returns a full profile with a signed photo URL, the monthly discount, numeric ratings, slots, links and occupied seats', async () => {
      returnFullMentor();

      const mentorProfile =
        await mentorProfileService.getMentorProfile(MIHAI_ID);

      expect(mentorProfile).toStrictEqual({
        mentorId: MIHAI_ID,
        firstName: 'Mihai',
        lastName: 'Popescu',
        photoUrl: SIGNED_PHOTO_URL,
        domainName: 'Marketing',
        bio: 'Growth marketer with ten years in B2B software.',
        highlights,
        socialLinks,
        description:
          'Weekly sessions on campaign planning, analytics and positioning.',
        conditions: 'Come to each session with one concrete question.',
        minKnowledge: 'Basic understanding of social media advertising.',
        perSessionPriceBani: 15000,
        monthlyPriceBani: 50000,
        monthlySessionsCount: 4,
        monthlyDiscountPercent: 17,
        availability: availabilitySlots,
        capacity: 5,
        occupiedSeats: 3,
        rating: 4.75,
        reviewCount: 8,
        categoryRatings: {
          communication: 4.9,
          expertise: 4.8,
          punctuality: 4.5,
          impact: 4.6,
        },
        hasTest: true,
        sponsorName: null,
      });
      expect(filesService.createDownloadUrl).toHaveBeenCalledExactlyOnceWith(
        AVATAR_STORAGE_KEY,
      );
      expect(
        enrolmentsService.countActiveByMentor,
      ).toHaveBeenCalledExactlyOnceWith(MIHAI_ID);
    });

    it('returns a mentor without avatar, stats, highlights, slots, links or prices with null photo, ratings and discount, 0 reviews and empty lists', async () => {
      returnBareMentor();

      const mentorProfile =
        await mentorProfileService.getMentorProfile(BIANCA_ID);

      expect(mentorProfile).toStrictEqual({
        mentorId: BIANCA_ID,
        firstName: 'Bianca',
        lastName: 'Pavel',
        photoUrl: null,
        domainName: null,
        bio: null,
        highlights: { workplaces: [], achievements: [], certifications: [] },
        socialLinks: [],
        description:
          'Portfolio reviews and career guidance for junior designers.',
        conditions: null,
        minKnowledge: null,
        perSessionPriceBani: null,
        monthlyPriceBani: null,
        monthlySessionsCount: null,
        monthlyDiscountPercent: null,
        availability: [],
        capacity: null,
        occupiedSeats: 0,
        rating: null,
        reviewCount: 0,
        categoryRatings: {
          communication: null,
          expertise: null,
          punctuality: null,
          impact: null,
        },
        hasTest: false,
        sponsorName: 'Brightpath Media',
      });
      expect(filesService.createDownloadUrl).not.toHaveBeenCalled();
    });

    it('reads the slots by day, then start time, and the social links by position, then id, for that mentor', async () => {
      returnFullMentor();

      await mentorProfileService.getMentorProfile(MIHAI_ID);

      expect(slotsQueryBuilder.from).toHaveBeenCalledExactlyOnceWith(
        'availability_slots',
        'slot',
      );
      expect(slotsQueryBuilder.where).toHaveBeenCalledExactlyOnceWith(
        'slot.mentor_id = :mentorId',
        { mentorId: MIHAI_ID },
      );
      expect(slotsQueryBuilder.orderBy).toHaveBeenCalledExactlyOnceWith(
        'slot.day_of_week',
        'ASC',
      );
      expect(slotsQueryBuilder.addOrderBy).toHaveBeenCalledExactlyOnceWith(
        'slot.start_time',
        'ASC',
      );
      expect(socialLinksQueryBuilder.from).toHaveBeenCalledExactlyOnceWith(
        'mentor_social_links',
        'social_link',
      );
      expect(socialLinksQueryBuilder.where).toHaveBeenCalledExactlyOnceWith(
        'social_link.mentor_id = :mentorId',
        { mentorId: MIHAI_ID },
      );
      expect(socialLinksQueryBuilder.orderBy).toHaveBeenCalledExactlyOnceWith(
        'social_link.position',
        'ASC',
      );
      expect(
        socialLinksQueryBuilder.addOrderBy,
      ).toHaveBeenCalledExactlyOnceWith('social_link.id', 'ASC');
    });
  });

  describe('findMentorReviews', () => {
    let publicMentorQueryBuilder: QueryBuilderMock;
    let countQueryBuilder: QueryBuilderMock;
    let pageQueryBuilder: QueryBuilderMock;

    const returnReviews = (
      total: string,
      reviewRows: (typeof reviewRow)[],
    ): void => {
      publicMentorQueryBuilder.getRawOne.mockResolvedValueOnce({
        mentorId: MIHAI_ID,
      });
      countQueryBuilder.getRawOne.mockResolvedValueOnce({ total });
      pageQueryBuilder.getRawMany.mockResolvedValueOnce(reviewRows);
    };

    beforeEach(() => {
      [publicMentorQueryBuilder, countQueryBuilder, pageQueryBuilder] =
        queueQueryBuilders();
    });

    it('throws NotFoundException for a mentor that is not public and runs no review query', async () => {
      publicMentorQueryBuilder.getRawOne.mockResolvedValueOnce(undefined);

      await expect(
        mentorProfileService.findMentorReviews(MIHAI_ID, {
          page: 1,
          pageSize: 20,
        }),
      ).rejects.toThrow(MENTOR_NOT_FOUND);
      expectPublicMentorQuery(publicMentorQueryBuilder, MIHAI_ID);
      expect(dataSource.createQueryBuilder).toHaveBeenCalledOnce();
    });

    it('lists the newest reviews first, then by id, skipping 20 reviews for page 3 with 10 reviews per page', async () => {
      returnReviews('25', []);

      await mentorProfileService.findMentorReviews(MIHAI_ID, {
        page: 3,
        pageSize: 10,
      });

      expect(pageQueryBuilder.from).toHaveBeenCalledExactlyOnceWith(
        'reviews',
        'review',
      );
      expect(pageQueryBuilder.innerJoin).toHaveBeenCalledExactlyOnceWith(
        'users',
        'author',
        'author.id = review.mentee_id',
      );
      expect(pageQueryBuilder.where).toHaveBeenCalledExactlyOnceWith(
        'review.mentor_id = :mentorId',
        { mentorId: MIHAI_ID },
      );
      expect(pageQueryBuilder.orderBy).toHaveBeenCalledExactlyOnceWith(
        'review.created_at',
        'DESC',
      );
      expect(pageQueryBuilder.addOrderBy).toHaveBeenCalledExactlyOnceWith(
        'review.id',
        'ASC',
      );
      expect(pageQueryBuilder.offset).toHaveBeenCalledExactlyOnceWith(20);
      expect(pageQueryBuilder.limit).toHaveBeenCalledExactlyOnceWith(10);
    });

    it("returns each review with the author's full name and the four categories", async () => {
      returnReviews('1', [reviewRow]);

      const mentorReviews = await mentorProfileService.findMentorReviews(
        MIHAI_ID,
        { page: 1, pageSize: 20 },
      );

      expect(mentorReviews.items).toStrictEqual([
        {
          authorName: 'Andreea Ionescu',
          createdAt: REVIEWED_AT,
          overallScore: 4.75,
          communication: {
            stars: 5,
            text: 'Explains every idea clearly and checks I understood.',
          },
          expertise: {
            stars: 5,
            text: 'Knows paid social campaigns in real depth.',
          },
          punctuality: {
            stars: 4,
            text: 'Started two sessions a few minutes late.',
          },
          impact: {
            stars: 5,
            text: 'I launched my first campaign after three sessions.',
          },
        },
      ]);
    });

    it('returns the page, the page size and the total read by the count query as a number', async () => {
      returnReviews('25', [reviewRow]);

      const mentorReviews = await mentorProfileService.findMentorReviews(
        MIHAI_ID,
        { page: 2, pageSize: 10 },
      );

      expect(countQueryBuilder.from).toHaveBeenCalledExactlyOnceWith(
        'reviews',
        'review',
      );
      expect(countQueryBuilder.select).toHaveBeenCalledExactlyOnceWith(
        'COUNT(*)',
        'total',
      );
      expect(countQueryBuilder.where).toHaveBeenCalledExactlyOnceWith(
        'review.mentor_id = :mentorId',
        { mentorId: MIHAI_ID },
      );
      expect(mentorReviews).toMatchObject({ page: 2, pageSize: 10, total: 25 });
    });
  });
});
