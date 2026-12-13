import { toHighlightLists } from './highlight-lists.util.js';

describe('toHighlightLists', () => {
  it('returns three empty lists for an empty highlights object', () => {
    expect(toHighlightLists({})).toStrictEqual({
      workplaces: [],
      achievements: [],
      certifications: [],
    });
  });

  it('fills only the missing lists of a partial highlights object', () => {
    const partialHighlights = { workplaces: ['Nordwave Software'] };

    expect(toHighlightLists(partialHighlights)).toStrictEqual({
      workplaces: ['Nordwave Software'],
      achievements: [],
      certifications: [],
    });
  });

  it('keeps a highlights object that has all three lists', () => {
    const fullHighlights = {
      workplaces: ['Nordwave Software', 'Brightpath Media'],
      achievements: [
        'Led the redesign of a banking app used by 2 million people',
      ],
      certifications: ['Google Ads Search Certification'],
    };

    expect(toHighlightLists(fullHighlights)).toStrictEqual(fullHighlights);
  });
});
