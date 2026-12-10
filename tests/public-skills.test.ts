import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { deepenQuestionsInstallCommand, supportPufuInstallCommand } from '../shared/skills';

it.each([deepenQuestionsInstallCommand, supportPufuInstallCommand])(
  'ships the public skill and references reachable from %s',
  async (command) => {
    const install = command.match(/^npx skills add (\S+\/tree\/main\/skills) --skill ([\w-]+) -g$/);
    expect(install).not.toBeNull();
    const name = install![2];
    const url = new URL(`../skills/${name}/SKILL.md`, import.meta.url);
    const skill = await readFile(url, 'utf8');
    const [, metadata] = skill.split(/^---$/m);
    expect(metadata).toMatch(new RegExp(`^name: ${name}$`, 'm'));
    expect(metadata).toMatch(/^ {2}version: '\d+\.\d+\.\d+'$/m);
    for (const [, reference] of skill.matchAll(/\]\((references\/[\w-]+\.md)(?:#[^)]+)?\)/g)) {
      expect(await readFile(new URL(reference, url), 'utf8')).toMatch(/^# /);
    }
  },
);
