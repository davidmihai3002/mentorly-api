import { Transform } from 'class-transformer';
import { IsArray, Matches } from 'class-validator';
import {
  MULTILINE_TEXT_MESSAGE,
  MULTILINE_TEXT_PATTERN,
  trimTextItems,
} from '../../common/index.js';

export class MentorshipApplicationQuestionsDto {
  @IsArray()
  @Transform(trimTextItems)
  @Matches(MULTILINE_TEXT_PATTERN, {
    each: true,
    message: MULTILINE_TEXT_MESSAGE,
  })
  questions: string[];
}
