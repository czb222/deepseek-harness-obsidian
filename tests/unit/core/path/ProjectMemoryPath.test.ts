import { defaultProjectMemoryPath, normalizeProjectMemoryPath } from '@/core/path/ProjectMemoryPath';

describe('normalizeProjectMemoryPath', () => {
  it.each([
    ['Work/Projects/MEMORY.md', 'Work/Projects/MEMORY.md'],
    ['  Work\\Projects//Notes.md  ', 'Work/Projects/Notes.md'],
    ['/Work/MEMORY.md', 'Work/MEMORY.md'],
    ['./Work/./MEMORY.md', 'Work/MEMORY.md'],
    ['MEMORY.md', 'MEMORY.md'],
    ['Work/Notes.MD', 'Work/Notes.MD'],
    ['.dsh-obsidian/projects/launch/MEMORY.md', '.dsh-obsidian/projects/launch/MEMORY.md'],
  ])('normalizes %o to the vault-relative file %o', (input, expected) => {
    expect(normalizeProjectMemoryPath(input)).toBe(expected);
  });

  it.each([
    ['Work/MEMORY', 'Work/MEMORY.md'],
    ['Work/notes.txt', 'Work/notes.txt.md'],
    ['plan', 'plan.md'],
  ])('appends the missing .md extension to %o', (input, expected) => {
    expect(normalizeProjectMemoryPath(input)).toBe(expected);
  });

  it.each([
    '',
    '   ',
    '/',
    '.',
    'Work/',
    'Work/.',
    'Work\\',
    '.md',
    'Work/.md',
    '../outside/MEMORY.md',
    'Work/../../outside.md',
    'C:/Docs/MEMORY.md',
    'C:\\Docs\\MEMORY.md',
    'C:MEMORY.md',
    '\\\\server\\share\\MEMORY.md',
    '//server/share/MEMORY.md',
    'Work/\u0007.md',
    'Work/what?.md',
    'Work/a:b.md',
    'Work/<plan>.md',
    'Wo|rk/plan.md',
    'Work/"plan".md',
    'Work/*.md',
  ])('rejects %o', (input) => {
    expect(normalizeProjectMemoryPath(input)).toBeNull();
  });
});

describe('defaultProjectMemoryPath', () => {
  it.each([
    ['Q3 Launch: Plan!', '.dsh-obsidian/projects/q3-launch-plan/MEMORY.md'],
    ['  Équipe Été  ', '.dsh-obsidian/projects/équipe-été/MEMORY.md'],
    ['', '.dsh-obsidian/projects/project/MEMORY.md'],
    ['!!!', '.dsh-obsidian/projects/project/MEMORY.md'],
    ['CON', '.dsh-obsidian/projects/project-con/MEMORY.md'],
    ['LPT1', '.dsh-obsidian/projects/project-lpt1/MEMORY.md'],
    ['Console', '.dsh-obsidian/projects/console/MEMORY.md'],
    ['a'.repeat(80), `.dsh-obsidian/projects/${'a'.repeat(48)}/MEMORY.md`],
  ])('derives the default for %o as %o', (name, expected) => {
    expect(defaultProjectMemoryPath(name)).toBe(expected);
    expect(normalizeProjectMemoryPath(expected)).toBe(expected);
  });
});
