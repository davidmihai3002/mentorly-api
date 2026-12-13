import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  getMonthlyDiscountPercent,
  type PageQueryDto,
} from '../common/index.js';
import { EnrolmentsService } from '../enrolments/index.js';
import { FilesService } from '../files/index.js';
import type {
  MentorAvailabilitySlotDto,
  MentorCategoryRatingsDto,
  MentorHighlightListsDto,
  MentorProfileResponseDto,
  MentorProfileSocialLinkDto,
  MentorReviewItemDto,
  MentorReviewsResponseDto,
} from './dto/index.js';
import { createSearchableMentorsQuery } from './searchable-mentors.query.js';
import { toHighlightLists } from './utils/index.js';

const MENTOR_NOT_FOUND_MESSAGE = 'Mentor not found.';

interface PublicMentorRow {
  mentorId: string;
}

interface MentorProfileRow {
  mentorId: string;
  firstName: string;
  lastName: string;
  avatarStorageKey: string | null;
  domainName: string | null;
  bio: string | null;
  storedHighlights: Partial<MentorHighlightListsDto>;
  description: string | null;
  conditions: string | null;
  minKnowledge: string | null;
  perSessionPriceBani: number | null;
  monthlyPriceBani: number | null;
  monthlySessionsCount: number | null;
  capacity: number | null;
  rating: number | null;
  statsReviewCount: number | null;
  communicationRating: number | null;
  expertiseRating: number | null;
  punctualityRating: number | null;
  impactRating: number | null;
  hasTest: boolean;
  sponsorName: string | null;
}

interface MentorProfileDetails {
  photoUrl: string | null;
  availability: MentorAvailabilitySlotDto[];
  socialLinks: MentorProfileSocialLinkDto[];
  occupiedSeats: number;
}

interface ReviewCountRow {
  total: string;
}

interface MentorReviewRow {
  authorFirstName: string;
  authorLastName: string;
  createdAt: Date;
  overallScore: number;
  communicationStars: number;
  communicationText: string;
  expertiseStars: number;
  expertiseText: string;
  punctualityStars: number;
  punctualityText: string;
  impactStars: number;
  impactText: string;
}

@Injectable()
export class MentorProfileService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly filesService: FilesService,
    private readonly enrolmentsService: EnrolmentsService,
  ) {}

  async getMentorProfile(mentorId: string): Promise<MentorProfileResponseDto> {
    const mentorProfileRow = await this.findMentorProfileRow(mentorId);
    if (mentorProfileRow === undefined) {
      throw new NotFoundException(MENTOR_NOT_FOUND_MESSAGE);
    }
    const [photoUrl, availability, socialLinks, occupiedSeats] =
      await Promise.all([
        this.createPhotoUrl(mentorProfileRow.avatarStorageKey),
        this.findAvailabilitySlots(mentorId),
        this.findSocialLinks(mentorId),
        this.enrolmentsService.countActiveByMentor(mentorId),
      ]);
    const mentorProfile = this.toMentorProfile(mentorProfileRow, {
      photoUrl,
      availability,
      socialLinks,
      occupiedSeats,
    });
    return mentorProfile;
  }

  async findMentorReviews(
    mentorId: string,
    query: PageQueryDto,
  ): Promise<MentorReviewsResponseDto> {
    await this.assertPublicMentor(mentorId);
    const { page, pageSize } = query;
    const [total, reviewRows] = await Promise.all([
      this.countMentorReviews(mentorId),
      this.findMentorReviewRows(mentorId, query),
    ]);
    const items = reviewRows.map((reviewRow) =>
      this.toMentorReviewItem(reviewRow),
    );
    return { items, page, pageSize, total };
  }

  private async findMentorProfileRow(
    mentorId: string,
  ): Promise<MentorProfileRow | undefined> {
    const mentorProfileRow = await createSearchableMentorsQuery(this.dataSource)
      .leftJoin('domains', 'domain', 'domain.id = profile.domain_id')
      .leftJoin(
        'mentor_rating_stats',
        'rating_stats',
        'rating_stats.mentor_id = profile.user_id',
      )
      .leftJoin('sponsors', 'sponsor', 'sponsor.id = profile.sponsor_id')
      .leftJoin('files', 'avatar', 'avatar.id = account.avatar_file_id')
      .select('profile.user_id', 'mentorId')
      .addSelect('account.first_name', 'firstName')
      .addSelect('account.last_name', 'lastName')
      .addSelect('avatar.storage_key', 'avatarStorageKey')
      .addSelect('domain.name', 'domainName')
      .addSelect('profile.bio', 'bio')
      .addSelect('profile.highlights', 'storedHighlights')
      .addSelect('mentorship.description', 'description')
      .addSelect('mentorship.conditions', 'conditions')
      .addSelect('mentorship.min_knowledge', 'minKnowledge')
      .addSelect('mentorship.per_session_price_bani', 'perSessionPriceBani')
      .addSelect('mentorship.monthly_price_bani', 'monthlyPriceBani')
      .addSelect('mentorship.monthly_sessions_count', 'monthlySessionsCount')
      .addSelect('profile.capacity', 'capacity')
      .addSelect('rating_stats.avg_overall::float8', 'rating')
      .addSelect('rating_stats.review_count', 'statsReviewCount')
      .addSelect(
        'rating_stats.avg_communication::float8',
        'communicationRating',
      )
      .addSelect('rating_stats.avg_expertise::float8', 'expertiseRating')
      .addSelect('rating_stats.avg_punctuality::float8', 'punctualityRating')
      .addSelect('rating_stats.avg_impact::float8', 'impactRating')
      .addSelect('mentorship.has_test', 'hasTest')
      .addSelect('sponsor.name', 'sponsorName')
      .andWhere('profile.user_id = :mentorId', { mentorId })
      .getRawOne<MentorProfileRow>();
    return mentorProfileRow;
  }

  private async findAvailabilitySlots(
    mentorId: string,
  ): Promise<MentorAvailabilitySlotDto[]> {
    const availabilitySlots = await this.dataSource
      .createQueryBuilder()
      .from('availability_slots', 'slot')
      .select('slot.day_of_week', 'dayOfWeek')
      .addSelect('slot.start_time', 'startTime')
      .addSelect('slot.end_time', 'endTime')
      .where('slot.mentor_id = :mentorId', { mentorId })
      .orderBy('slot.day_of_week', 'ASC')
      .addOrderBy('slot.start_time', 'ASC')
      .getRawMany<MentorAvailabilitySlotDto>();
    return availabilitySlots;
  }

  private async findSocialLinks(
    mentorId: string,
  ): Promise<MentorProfileSocialLinkDto[]> {
    const socialLinks = await this.dataSource
      .createQueryBuilder()
      .from('mentor_social_links', 'social_link')
      .select('social_link.platform', 'platform')
      .addSelect('social_link.url', 'url')
      .where('social_link.mentor_id = :mentorId', { mentorId })
      .orderBy('social_link.position', 'ASC')
      .addOrderBy('social_link.id', 'ASC')
      .getRawMany<MentorProfileSocialLinkDto>();
    return socialLinks;
  }

  private async createPhotoUrl(
    avatarStorageKey: string | null,
  ): Promise<string | null> {
    if (avatarStorageKey === null) {
      return null;
    }
    const photoUrl =
      await this.filesService.createDownloadUrl(avatarStorageKey);
    return photoUrl;
  }

  private toMentorProfile(
    mentorProfileRow: MentorProfileRow,
    mentorProfileDetails: MentorProfileDetails,
  ): MentorProfileResponseDto {
    const {
      mentorId,
      firstName,
      lastName,
      domainName,
      bio,
      storedHighlights,
      description,
      conditions,
      minKnowledge,
      perSessionPriceBani,
      monthlyPriceBani,
      monthlySessionsCount,
      capacity,
      rating,
      statsReviewCount,
      hasTest,
      sponsorName,
    } = mentorProfileRow;
    const { photoUrl, availability, socialLinks, occupiedSeats } =
      mentorProfileDetails;
    const highlights = toHighlightLists(storedHighlights);
    const monthlyDiscountPercent = getMonthlyDiscountPercent(
      perSessionPriceBani,
      monthlyPriceBani,
      monthlySessionsCount,
    );
    const reviewCount = statsReviewCount ?? 0;
    const categoryRatings = this.toCategoryRatings(mentorProfileRow);
    return {
      mentorId,
      firstName,
      lastName,
      photoUrl,
      domainName,
      bio,
      highlights,
      socialLinks,
      description,
      conditions,
      minKnowledge,
      perSessionPriceBani,
      monthlyPriceBani,
      monthlySessionsCount,
      monthlyDiscountPercent,
      availability,
      capacity,
      occupiedSeats,
      rating,
      reviewCount,
      categoryRatings,
      hasTest,
      sponsorName,
    };
  }

  private toCategoryRatings(
    mentorProfileRow: MentorProfileRow,
  ): MentorCategoryRatingsDto {
    const {
      communicationRating,
      expertiseRating,
      punctualityRating,
      impactRating,
    } = mentorProfileRow;
    return {
      communication: communicationRating,
      expertise: expertiseRating,
      punctuality: punctualityRating,
      impact: impactRating,
    };
  }

  private async assertPublicMentor(mentorId: string): Promise<void> {
    const publicMentorRow = await createSearchableMentorsQuery(this.dataSource)
      .select('profile.user_id', 'mentorId')
      .andWhere('profile.user_id = :mentorId', { mentorId })
      .getRawOne<PublicMentorRow>();
    if (publicMentorRow === undefined) {
      throw new NotFoundException(MENTOR_NOT_FOUND_MESSAGE);
    }
  }

  private async countMentorReviews(mentorId: string): Promise<number> {
    const countRow = await this.dataSource
      .createQueryBuilder()
      .from('reviews', 'review')
      .select('COUNT(*)', 'total')
      .where('review.mentor_id = :mentorId', { mentorId })
      .getRawOne<ReviewCountRow>();
    const total = Number(countRow?.total ?? 0);
    return total;
  }

  private async findMentorReviewRows(
    mentorId: string,
    query: PageQueryDto,
  ): Promise<MentorReviewRow[]> {
    const { page, pageSize } = query;
    const skippedReviews = (page - 1) * pageSize;
    const reviewRows = await this.dataSource
      .createQueryBuilder()
      .from('reviews', 'review')
      .innerJoin('users', 'author', 'author.id = review.mentee_id')
      .select('author.first_name', 'authorFirstName')
      .addSelect('author.last_name', 'authorLastName')
      .addSelect('review.created_at', 'createdAt')
      .addSelect('review.overall_score::float8', 'overallScore')
      .addSelect('review.communication_stars', 'communicationStars')
      .addSelect('review.communication_text', 'communicationText')
      .addSelect('review.expertise_stars', 'expertiseStars')
      .addSelect('review.expertise_text', 'expertiseText')
      .addSelect('review.punctuality_stars', 'punctualityStars')
      .addSelect('review.punctuality_text', 'punctualityText')
      .addSelect('review.impact_stars', 'impactStars')
      .addSelect('review.impact_text', 'impactText')
      .where('review.mentor_id = :mentorId', { mentorId })
      .orderBy('review.created_at', 'DESC')
      .addOrderBy('review.id', 'ASC')
      .offset(skippedReviews)
      .limit(pageSize)
      .getRawMany<MentorReviewRow>();
    return reviewRows;
  }

  private toMentorReviewItem(reviewRow: MentorReviewRow): MentorReviewItemDto {
    const {
      authorFirstName,
      authorLastName,
      createdAt,
      overallScore,
      communicationStars,
      communicationText,
      expertiseStars,
      expertiseText,
      punctualityStars,
      punctualityText,
      impactStars,
      impactText,
    } = reviewRow;
    const authorName = `${authorFirstName} ${authorLastName}`;
    const communication = {
      stars: communicationStars,
      text: communicationText,
    };
    const expertise = { stars: expertiseStars, text: expertiseText };
    const punctuality = { stars: punctualityStars, text: punctualityText };
    const impact = { stars: impactStars, text: impactText };
    return {
      authorName,
      createdAt,
      overallScore,
      communication,
      expertise,
      punctuality,
      impact,
    };
  }
}
