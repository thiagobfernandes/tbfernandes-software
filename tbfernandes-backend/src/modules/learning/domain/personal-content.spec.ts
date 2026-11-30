import { personalMetadata, type PersonalContent } from './course-content';

const video: PersonalContent = {
  kind: 'video',
  title: 'Aula',
  description: '',
  parent: null,
  order: 1,
};
describe('personal lesson resources', () => {
  it('uses the catalog player for YouTube and preserves direct video files', () => {
    expect(
      personalMetadata({ ...video, url: 'https://youtu.be/abcdefghijk' }),
    ).toMatchObject({
      externalId: 'abcdefghijk',
      embedProvider: 'youtube',
      url: 'https://www.youtube.com/watch?v=abcdefghijk',
    });
    expect(
      personalMetadata({ ...video, url: 'https://example.org/video.mp4' })
        .embedProvider,
    ).toBeUndefined();
  });
  it('requires a source for video and supplementary materials', () => {
    expect(() => personalMetadata(video)).toThrow();
    expect(() =>
      personalMetadata({ ...video, kind: 'external_resource' }),
    ).toThrow();
    expect(() =>
      personalMetadata({
        ...video,
        kind: 'external_resource',
        material: 'document',
      }),
    ).not.toThrow();
  });
});
