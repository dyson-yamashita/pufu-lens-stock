import type { Stock } from '../../../shared/domain';
import type { PufuScore } from '../../../shared/pufu';
import { t } from '../../i18n/i18n';

function node(uuid: string, text = '') {
  return { uuid, text, comment: { color: 'blue' as const, text: '' } };
}

export function meetingScore(topic: 'time' | 'anonymous'): PufuScore {
  return {
    gainingGoal: node('goal', t('home.goal_text')),
    winCondition: node('win', t('sample.win')),
    purposes: [
      {
        ...node('purpose', t(`home.${topic}.purpose`)),
        measures: [{ ...node('action', t(`home.${topic}.action`)), color: 'white' }],
      },
    ],
    elements: {
      people: node('people', t('sample.people')),
      money: node('money'),
      time: node('time', t('sample.time')),
      quality: node('quality'),
      businessScheme: node('business'),
      environment: node('environment'),
      rival: node('rival'),
      foreignEnemy: node('external'),
    },
  };
}

export function meetingQuestions() {
  return (['time', 'anonymous'] as const).map((topic) => ({
    topic,
    text: t(`home.${topic}.question`),
    score: meetingScore(topic),
  }));
}

export type MeetingQuestion = ReturnType<typeof meetingQuestions>[number];

export function meetingStocks(): Stock[] {
  return (['memo', 'summary'] as const).map((key) => ({
    id: key,
    article_id: key,
    project_id: 'sample',
    project_name: t('sample.project'),
    title: t(`sample.${key}`),
    source_type: 'text',
    source_url: '',
    domain: '',
    note: '',
    status: 'ready',
    is_favorite: 0,
    summary: { overview: t(`home.${key}_text`), topics: [], keyPoints: [] },
    error: null,
    created_at: new Date().toISOString(),
    model: null,
  }));
}
