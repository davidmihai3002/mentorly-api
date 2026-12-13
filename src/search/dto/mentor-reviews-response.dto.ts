interface MentorReviewCategoryDto {
  stars: number;
  text: string;
}

export interface MentorReviewItemDto {
  authorName: string;
  createdAt: Date;
  overallScore: number;
  communication: MentorReviewCategoryDto;
  expertise: MentorReviewCategoryDto;
  punctuality: MentorReviewCategoryDto;
  impact: MentorReviewCategoryDto;
}

export interface MentorReviewsResponseDto {
  items: MentorReviewItemDto[];
  page: number;
  pageSize: number;
  total: number;
}
