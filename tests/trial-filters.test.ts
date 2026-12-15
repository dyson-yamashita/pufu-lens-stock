import { expect, it } from 'vitest';
import { createTrialData } from '../src/features/trial/data';

it('試用中のフィルター件数は検索対象の全ページとお気に入りの変更を反映する', () => {
  const trial = createTrialData();
  for (let i = 0; i < 8; i++) trial.addQuestion('private-trial ' + i, []);
  const query = 'private-trial';
  const { questions } = trial.questions(new URLSearchParams({ q: query, limit: '6' }));
  expect(questions).toHaveLength(6);
  trial.updateQuestion(questions[0].id, { is_favorite: 1 });
  expect(trial.questionCounts(query)).toEqual({ all: 8, user: 8, ai: 0, favorites: 1 });
  trial.updateQuestion(questions[0].id, { is_favorite: 0 });
  expect(trial.questionCounts(query).favorites).toBe(0);
});
