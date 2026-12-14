import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const MENTORSHIP_QUESTION_KIND = {
  APPLICATION: 'APPLICATION',
  TEST: 'TEST',
} as const;

type MentorshipQuestionKind =
  (typeof MENTORSHIP_QUESTION_KIND)[keyof typeof MENTORSHIP_QUESTION_KIND];

@Entity({ name: 'mentorship_questions' })
export class MentorshipQuestion {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ name: 'mentorship_id', type: 'uuid', nullable: false })
  mentorshipId: string;

  @Column({ name: 'kind', type: 'text', nullable: false })
  kind: MentorshipQuestionKind;

  @Column({ name: 'prompt', type: 'text', nullable: false })
  prompt: string;

  @Column({ name: 'position', type: 'smallint', nullable: false })
  position: number;
}
