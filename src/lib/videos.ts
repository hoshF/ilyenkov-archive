import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { buildCache } from './cache';
import { isCalendarDate } from './calendar-date.mjs';
import { renderPublicMarkdown, type ArticleHeading } from './markdown';

const videosRoot = path.join(process.cwd(), 'editorial', 'videos');
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const IsoDateSchema = z.string().refine(isCalendarDate, 'Publication date must be a real calendar date');

const LinkSchema = z.object({
  label: z.string().trim().min(1),
  href: z.string().trim().min(1).refine(
    (value) => (value.startsWith('/') && !value.startsWith('//')) || /^https?:\/\//.test(value),
    'Link must be a site-root path or http(s) URL',
  ),
}).strict();

const ThumbSchema = z.object({
  src: z.string().regex(/^\/videos\/[a-z0-9/_-]+\.(?:png|jpe?g|webp|avif)$/),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
}).strict();

const VideoChapterSchema = z.object({
  id: z.string().trim().min(1),
  timestamp: z.string().regex(/^\d{2}:\d{2}(?::\d{2})?$/),
  exactSeconds: z.number().nonnegative(),
  title: z.string().trim().min(1),
}).strict();

const VideoSegmentSchema = z.object({
  timestamp: z.string().regex(/^\d{2}:\d{2}(?::\d{2})?$/),
  title: z.string().trim().min(1),
  note: z.string().trim().min(1),
}).strict();

const MusicCreditSchema = z.object({
  role: z.string().trim().min(1),
  credit: z.string().trim().min(1),
  detail: z.string().trim().min(1),
  verification: z.string().trim().min(1).optional(),
}).strict();

const ReferenceItemSchema = z.object({
  title: z.string().trim().min(1),
  detail: z.string().trim().min(1),
  links: z.array(LinkSchema).optional(),
}).strict();

const ReferenceGroupSchema = z.object({
  group: z.string().trim().min(1),
  items: z.array(ReferenceItemSchema).min(1),
}).strict();

const PhotoAssetSchema = z.object({
  id: z.string().trim().min(1),
  chapter: z.string().trim().min(1),
  title: z.string().trim().min(1),
  era: z.string().trim().min(1),
  source: z.string().trim().min(1),
  sourceUrl: z.url({ protocol: /^https?$/ }).optional(),
  thumb: ThumbSchema.optional(),
}).strict();

const DocumentAssetSchema = z.object({
  id: z.string().trim().min(1),
  chapter: z.string().trim().min(1),
  title: z.string().trim().min(1),
  edition: z.string().trim().min(1),
  archiveRef: z.string().trim().min(1).optional(),
  note: z.string().trim().min(1),
  sourceUrl: z.url({ protocol: /^https?$/ }).optional(),
  links: z.array(LinkSchema).optional(),
  thumb: ThumbSchema.optional(),
}).strict();

export const VideoMetaSchema = z.object({
  id: z.string().regex(idPattern),
  episode: z.number().int().positive(),
  title: z.string().trim().min(1),
  credits: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  listSummary: z.string().trim().min(1).optional(),
  displayDuration: z.string().trim().min(1).optional(),
  duration: z.string().trim().min(1),
  durationIso: z.string().regex(/^PT(?:\d+H)?(?:\d+M)?(?:\d+S)?$/),
  status: z.string().trim().min(1),
  published: IsoDateSchema.optional(),
  cover: z.object({
    src: z.string().regex(/^\/videos\/[a-z0-9/_-]+\.(?:png|jpe?g|webp|avif)$/),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    alt: z.string().trim().min(1),
    note: z.string().trim().min(1).optional(),
  }).strict(),
  bilibili: z.object({
    status: z.string().trim().min(1),
    url: z.url({ protocol: /^https$/ }).optional(),
    bvid: z.string().regex(/^BV[0-9A-Za-z]+$/).optional(),
    note: z.string().trim().min(1),
  }).strict(),
  timeline: z.object({
    introOffsetSeconds: z.number().nonnegative(),
    note: z.string().trim().min(1),
    intro: VideoSegmentSchema.optional(),
    chapters: z.array(VideoChapterSchema).min(1),
    outro: VideoSegmentSchema.optional(),
  }).strict(),
  production: z.object({
    producer: z.string().trim().min(1),
    workflow: z.string().trim().min(1),
    narration: z.string().trim().min(1),
    spec: z.string().trim().min(1),
    music: z.array(MusicCreditSchema).min(1),
    rightsNote: z.string().trim().min(1),
  }).strict(),
  references: z.array(ReferenceGroupSchema).min(1),
  furtherReading: z.array(ReferenceItemSchema).optional(),
  visualAssets: z.object({
    note: z.string().trim().min(1),
    photos: z.array(PhotoAssetSchema),
    documents: z.array(DocumentAssetSchema),
  }).strict(),
}).strict();

export type VideoMeta = z.infer<typeof VideoMetaSchema>;

export interface VideoChapter extends z.infer<typeof VideoChapterSchema> {
  headingId: string;
}

export interface VideoEpisode extends VideoMeta {
  route: string;
  scriptRoute: string;
  sourcesRoute: string;
  scriptHtml: string;
  scriptHeadings: ArticleHeading[];
  chaptersWithAnchors: VideoChapter[];
}

function episodeDirs(): string[] {
  if (!existsSync(videosRoot)) return [];
  return readdirSync(videosRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && idPattern.test(entry.name))
    .map((entry) => entry.name)
    .sort();
}

function stripLeadingTitle(markdown: string, expectedTitle: string): string {
  const normalized = markdown.replace(/^\uFEFF/, '').trim();
  const lines = normalized.split(/\r?\n/);
  if (lines[0]?.trim() === `# ${expectedTitle}`) {
    return lines.slice(1).join('\n').trim();
  }
  return normalized;
}

export const getVideos = buildCache((): Promise<VideoEpisode[]> => (
  Promise.all(episodeDirs().map(async (dir) => {
    const metaPath = path.join(videosRoot, dir, 'meta.json');
    const scriptPath = path.join(videosRoot, dir, 'script.md');
    const rawMeta = JSON.parse(readFileSync(metaPath, 'utf8'));
    const meta = VideoMetaSchema.parse(rawMeta);
    if (meta.id !== dir) {
      throw new Error(`Video directory name does not match id: ${dir}`);
    }
    const rawScript = readFileSync(scriptPath, 'utf8');
    const scriptBody = stripLeadingTitle(rawScript, meta.title);
    if (!scriptBody) throw new Error(`Video script has no body: ${dir}`);

    const rendered = await renderPublicMarkdown(scriptBody);
    const headingByText = new Map(rendered.headings.map((h) => [h.text, h.id]));
    const chaptersWithAnchors: VideoChapter[] = meta.timeline.chapters.map((chapter) => {
      const headingId = headingByText.get(chapter.title);
      if (!headingId) {
        throw new Error(`Video chapter title not found in script headings: ${chapter.title}`);
      }
      return { ...chapter, headingId };
    });

    const route = `/videos/${meta.id}/`;
    return {
      ...meta,
      route,
      scriptRoute: `${route}script/`,
      sourcesRoute: `${route}sources/`,
      scriptHtml: rendered.html,
      scriptHeadings: rendered.headings,
      chaptersWithAnchors,
    } satisfies VideoEpisode;
  })).then((videos) => {
    const seenEpisodes = new Set<number>();
    for (const video of videos) {
      if (seenEpisodes.has(video.episode)) {
        throw new Error(`Video episode number is not unique: ${video.episode}`);
      }
      seenEpisodes.add(video.episode);
    }
    return videos.sort((left, right) => right.episode - left.episode || left.id.localeCompare(right.id));
  })
));
