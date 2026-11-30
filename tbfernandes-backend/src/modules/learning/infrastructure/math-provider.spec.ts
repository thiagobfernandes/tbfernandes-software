import { gradeAnswer, validateCatalog } from '../domain/course-content';
import { MathProvider } from './math-provider';

describe('mathematics catalog', () => {
  const [items] = new MathProvider().discover();
  it('imports the ordered pilot with a complete teaching and practice sequence', () => {
    expect(() => validateCatalog(items)).not.toThrow();
    for (const lesson of items.filter((item) => item.kind === 'lesson')) {
      const resources = items.filter((item) => item.parent === lesson.key);
      expect(resources.some((item) => item.kind === 'article')).toBe(true);
      expect(
        resources.some((item) => ['exercise', 'quiz'].includes(item.kind)),
      ).toBe(true);
    }
  });
  it('validates attribution and rejects unreviewed sources', () => {
    const provider = new MathProvider();
    for (const item of items)
      expect(() => provider.validateSource(item)).not.toThrow();
    const video = items.find((item) => item.kind === 'video')!;
    expect(() =>
      provider.validateSource({
        ...video,
        metadata: { ...video.metadata, url: 'https://example.org' },
      }),
    ).toThrow();
  });
  it('checks alternatives against the approved answer', () => {
    const meta = items.find(
      (item) => item.key === 'subtract-practice',
    )!.metadata;
    expect(gradeAnswer(meta, meta.answer!)).toBe(true);
    expect(gradeAnswer(meta, meta.choices![1])).toBe(false);
  });
  it('refuses duplicate keys and orphan lessons', () => {
    expect(() => validateCatalog([...items, items[0]])).toThrow();
    expect(() => validateCatalog(items.slice(1))).toThrow();
  });
  it('grades numeric answers in Portuguese without accepting blank or JS literals', () => {
    const meta = items.find(
      (item) => item.key === 'addition-practice',
    )!.metadata;
    expect(gradeAnswer(meta, '13,00')).toBe(true);
    for (const value of ['', '0xd', '1.3e1', '12', '13.00000000000000001'])
      expect(gradeAnswer(meta, value)).toBe(false);
  });
});
