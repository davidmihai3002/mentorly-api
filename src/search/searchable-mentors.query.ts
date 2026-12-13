import type { DataSource, ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import { MENTOR_PROFILE_STATUS } from '../profiles/index.js';

export const createSearchableMentorsQuery = (
  dataSource: DataSource,
): SelectQueryBuilder<ObjectLiteral> => {
  const searchableMentorsQuery = dataSource
    .createQueryBuilder()
    .from('mentor_profiles', 'profile')
    .innerJoin('users', 'account', 'account.id = profile.user_id')
    .innerJoin(
      'mentorships',
      'mentorship',
      'mentorship.mentor_id = profile.user_id',
    )
    .where('profile.status = :approvedStatus', {
      approvedStatus: MENTOR_PROFILE_STATUS.APPROVED,
    })
    .andWhere('account.deleted_at IS NULL')
    .andWhere('mentorship.published_at IS NOT NULL');
  return searchableMentorsQuery;
};
