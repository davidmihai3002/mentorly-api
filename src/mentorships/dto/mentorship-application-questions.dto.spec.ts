import { BadRequestException, type ArgumentMetadata } from '@nestjs/common';
import { createValidationPipe } from '../../common/index.js';
import { MentorshipApplicationQuestionsDto } from './mentorship-application-questions.dto.js';

const bodyMetadata: ArgumentMetadata = {
  type: 'body',
  metatype: MentorshipApplicationQuestionsDto,
};

const applicationQuestions = [
  'What have you built with JavaScript so far?',
  'Which goal do you want to reach in the next three months?',
  'How many hours a week can you practise between sessions?',
];

const validateApplicationQuestions = (body: object): Promise<unknown> =>
  createValidationPipe().transform(body, bodyMetadata);

describe('MentorshipApplicationQuestionsDto validation', () => {
  it('accepts an empty list of questions', async () => {
    const emptyDto = Object.assign(new MentorshipApplicationQuestionsDto(), {
      questions: [],
    });

    await expect(
      validateApplicationQuestions({ questions: [] }),
    ).resolves.toStrictEqual(emptyDto);
  });

  it('accepts several questions and trims them', async () => {
    const paddedQuestions = applicationQuestions.map(
      (question) => ` \n${question}\t `,
    );
    const trimmedDto = Object.assign(new MentorshipApplicationQuestionsDto(), {
      questions: applicationQuestions,
    });

    await expect(
      validateApplicationQuestions({ questions: paddedQuestions }),
    ).resolves.toStrictEqual(trimmedDto);
  });

  it('accepts a question with a line break inside', async () => {
    const multilineBody = { questions: ['First line\nsecond line'] };
    const multilineDto = Object.assign(
      new MentorshipApplicationQuestionsDto(),
      multilineBody,
    );

    await expect(
      validateApplicationQuestions(multilineBody),
    ).resolves.toStrictEqual(multilineDto);
  });

  it('rejects a body without the questions field', async () => {
    await expect(validateApplicationQuestions({})).rejects.toThrow(
      BadRequestException,
    );
  });

  it('rejects questions that are not an array', async () => {
    await expect(
      validateApplicationQuestions({ questions: applicationQuestions[0] }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects a question that is not a string', async () => {
    await expect(
      validateApplicationQuestions({
        questions: [applicationQuestions[0], 42],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects a blank question', async () => {
    await expect(
      validateApplicationQuestions({
        questions: [applicationQuestions[0], ' \r\n\t '],
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects a question with a control character', async () => {
    await expect(
      validateApplicationQuestions({
        questions: ['What have you\u0000built with JavaScript so far?'],
      }),
    ).rejects.toThrow(BadRequestException);
  });
});
