import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { POSTGRES_INTEGER_MAX } from '../../common/index.js';

const FIRST_PAGE = 1;
const MIN_PAGE_SIZE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

export class PageQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(FIRST_PAGE)
  @Max(POSTGRES_INTEGER_MAX)
  page: number = FIRST_PAGE;

  @Type(() => Number)
  @IsInt()
  @Min(MIN_PAGE_SIZE)
  @Max(MAX_PAGE_SIZE)
  pageSize: number = DEFAULT_PAGE_SIZE;
}
