export interface MentorHighlightListsDto {
  workplaces: string[];
  achievements: string[];
  certifications: string[];
}

export interface MentorProfileSocialLinkDto {
  platform: string;
  url: string;
}

export interface MentorAvailabilitySlotDto {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface MentorCategoryRatingsDto {
  communication: number | null;
  expertise: number | null;
  punctuality: number | null;
  impact: number | null;
}

export interface MentorProfileResponseDto {
  mentorId: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  domainName: string | null;
  bio: string | null;
  highlights: MentorHighlightListsDto;
  socialLinks: MentorProfileSocialLinkDto[];
  description: string | null;
  conditions: string | null;
  minKnowledge: string | null;
  perSessionPriceBani: number | null;
  monthlyPriceBani: number | null;
  monthlySessionsCount: number | null;
  monthlyDiscountPercent: number | null;
  availability: MentorAvailabilitySlotDto[];
  capacity: number | null;
  occupiedSeats: number;
  rating: number | null;
  reviewCount: number;
  categoryRatings: MentorCategoryRatingsDto;
  hasTest: boolean;
  sponsorName: string | null;
}
