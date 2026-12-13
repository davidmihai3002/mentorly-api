import type { MentorHighlightListsDto } from '../dto/index.js';

export const toHighlightLists = (
  storedHighlights: Partial<MentorHighlightListsDto>,
): MentorHighlightListsDto => {
  const {
    workplaces = [],
    achievements = [],
    certifications = [],
  } = storedHighlights;
  return { workplaces, achievements, certifications };
};
