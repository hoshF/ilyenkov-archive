import { readFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { buildCache } from './cache';

const dataPath = path.join(process.cwd(), 'editorial', 'books', 'sobranie-sochineniy.json');

const InternalOrExternalLinkSchema = z.object({
  label: z.string().trim().min(1),
  href: z.string().trim().min(1).refine(
    (value) => (value.startsWith('/') && !value.startsWith('//')) || /^https?:\/\//.test(value),
    'Link must be a site-root path or http(s) URL',
  ),
  kind: z.enum(['work', 'book', 'article', 'researcher', 'external']).optional(),
}).strict();

const TocSubitemSchema = z.object({
  titleZh: z.string().trim().min(1),
  originalTitle: z.string().trim().min(1),
  page: z.number().int().positive(),
}).strict();

const TocEntrySchema = z.object({
  titleZh: z.string().trim().min(1),
  originalTitle: z.string().trim().min(1),
  page: z.number().int().positive(),
  note: z.string().trim().min(1).optional(),
  links: z.array(InternalOrExternalLinkSchema).optional(),
  subitems: z.array(TocSubitemSchema).optional(),
}).strict();

const TocSectionSchema = z.object({
  titleZh: z.string().trim().min(1),
  originalTitle: z.string().trim().min(1).optional(),
  page: z.number().int().positive().optional(),
  entries: z.array(TocEntrySchema).min(1),
}).strict();

export const CollectedWorksVolumeSchema = z.object({
  slug: z.string().regex(/^tom-\d{2}$/),
  volume: z.number().int().positive(),
  titleZh: z.string().trim().min(1),
  originalTitle: z.string().trim().min(1),
  cover: z.object({
    src: z.string().regex(/^\/covers\/sobranie-sochineniy-tom-\d{2}\.(?:jpg|png|webp)$/),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }).strict(),
  firstYear: z.string().regex(/^\d{4}$/),
  verifiedPrintYear: z.string().regex(/^\d{4}$/).optional(),
  yearNote: z.string().trim().min(1).optional(),
  pages: z.number().int().positive(),
  pagesNote: z.string().trim().min(1).optional(),
  isbn: z.string().regex(/^978-5-88373-\d{3}-\d$/),
  publisherUrl: z.url({ protocol: /^https$/ }),
  verificationStatus: z.enum(['verified_local_scan', 'catalog_only_pending_scan']),
  approvalNote: z.string().trim().min(1).optional(),
  reviewers: z.array(z.string().trim().min(1)).optional(),
  editorialCredits: z.string().trim().min(1).optional(),
  summary: z.string().trim().min(1),
  editionNote: z.string().trim().min(1).optional(),
  publicVersionNotes: z.array(z.string().trim().min(1)).optional(),
  tocPendingNote: z.string().trim().min(1).optional(),
  sections: z.array(TocSectionSchema),
}).strict();

export const CollectedWorksSchema = z.object({
  id: z.literal('sobranie-sochineniy'),
  titleZh: z.string().trim().min(1),
  originalTitle: z.string().trim().min(1),
  author: z.string().trim().min(1),
  institution: z.string().trim().min(1),
  publisher: z.string().trim().min(1),
  years: z.string().trim().min(1),
  publisherCatalogUrl: z.url({ protocol: /^https$/ }),
  summary: z.string().trim().min(1),
  scopeNotes: z.array(z.string().trim().min(1)).min(1),
  pendingNotes: z.array(z.string().trim().min(1)).min(1),
  volumes: z.array(CollectedWorksVolumeSchema).min(1),
}).strict().refine(
  (data) => new Set(data.volumes.map((v) => v.slug)).size === data.volumes.length,
  { message: 'Volume slugs must be unique' },
);

export type CollectedWorksData = z.infer<typeof CollectedWorksSchema>;
export type CollectedWorksVolumeMeta = z.infer<typeof CollectedWorksVolumeSchema>;

export interface CollectedWorksVolume extends CollectedWorksVolumeMeta {
  route: string;
  entryCount: number;
}

export interface CollectedWorks extends Omit<CollectedWorksData, 'volumes'> {
  route: string;
  volumes: CollectedWorksVolume[];
  verifiedVolumeCount: number;
  totalEntryCount: number;
}

export const getCollectedWorks = buildCache((): CollectedWorks => {
  const parsed = CollectedWorksSchema.parse(JSON.parse(readFileSync(dataPath, 'utf8')));
  const volumes: CollectedWorksVolume[] = [...parsed.volumes]
    .sort((a, b) => a.volume - b.volume)
    .map((vol) => ({
      ...vol,
      route: `/books/sobranie-sochineniy/${vol.slug}/`,
      entryCount: vol.sections.reduce((sum, sec) => sum + sec.entries.length, 0),
    }));

  return {
    ...parsed,
    route: '/books/sobranie-sochineniy/',
    volumes,
    verifiedVolumeCount: volumes.filter((v) => v.verificationStatus === 'verified_local_scan').length,
    totalEntryCount: volumes.reduce((sum, v) => sum + v.entryCount, 0),
  };
});

export function adjacentVolumes(
  volumes: CollectedWorksVolume[],
  current: CollectedWorksVolume,
): { previous: CollectedWorksVolume | null; next: CollectedWorksVolume | null } {
  return {
    previous: volumes.find((v) => v.volume === current.volume - 1) ?? null,
    next: volumes.find((v) => v.volume === current.volume + 1) ?? null,
  };
}
