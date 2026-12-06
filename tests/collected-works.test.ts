import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { adjacentVolumes, getCollectedWorks } from '../src/lib/collected-works';
import { builtRoutePath, withoutStructuredData } from './helpers/pages';

describe('collected works (Собрание сочинений)', () => {
  it('loads all 10 volumes with verified bibliographic facts and local covers', () => {
    const series = getCollectedWorks();
    expect(series.route).toBe('/books/sobranie-sochineniy/');
    expect(series.volumes).toHaveLength(10);
    expect(series.verifiedVolumeCount).toBe(9);
    expect(series.totalEntryCount).toBeGreaterThan(100);

    // 核对各卷真实封面存在、卷号连续。
    series.volumes.forEach((vol, index) => {
      expect(vol.volume).toBe(index + 1);
      expect(vol.slug).toBe(`tom-${String(index + 1).padStart(2, '0')}`);
      expect(vol.route).toBe(`/books/sobranie-sochineniy/${vol.slug}/`);
      const coverPath = path.join(process.cwd(), 'public', vol.cover.src.replace(/^\//, ''));
      expect(existsSync(coverPath), `${vol.slug} cover should exist`).toBe(true);
    });

    // 关键核校事实：第 6 卷实印 512 页（纠正出版社书目 448 页），第 8 卷补齐 ISBN 与页数，第 10 卷明确待核。
    const vol6 = series.volumes.find((v) => v.slug === 'tom-06')!;
    expect(vol6.pages).toBe(512);
    expect(vol6.verificationStatus).toBe('verified_local_scan');

    const vol8 = series.volumes.find((v) => v.slug === 'tom-08')!;
    expect(vol8.pages).toBe(544);
    expect(vol8.isbn).toBe('978-5-88373-835-6');

    const vol10 = series.volumes.find((v) => v.slug === 'tom-10')!;
    expect(vol10.verificationStatus).toBe('catalog_only_pending_scan');
    expect(vol10.sections).toEqual([]);
    expect(vol10.tocPendingNote).toBeTruthy();

    // 相邻卷导航逻辑正确。
    expect(adjacentVolumes(series.volumes, series.volumes[0])).toMatchObject({
      previous: null,
      next: { slug: 'tom-02' },
    });
    expect(adjacentVolumes(series.volumes, series.volumes[9])).toMatchObject({
      previous: { slug: 'tom-09' },
      next: null,
    });
  });

  it('links the collected works overview from /books/ and builds all 11 routes without extra scripts', () => {
    const booksIndex = readFileSync(builtRoutePath('/books/'), 'utf8');
    expect(booksIndex).toContain('href="/books/sobranie-sochineniy/"');
    expect(booksIndex).toContain('伊里因科夫全集');

    const series = getCollectedWorks();
    const overviewHtml = readFileSync(builtRoutePath(series.route), 'utf8');
    expect(withoutStructuredData(overviewHtml)).not.toMatch(/<script\b/);
    expect(overviewHtml).toContain('Собрание сочинений');
    expect(overviewHtml).toContain('缺失资料与待核事项');

    for (const vol of series.volumes) {
      expect(overviewHtml, vol.slug).toContain(`href="${vol.route}"`);
      expect(existsSync(builtRoutePath(vol.route)), vol.route).toBe(true);
      const volHtml = readFileSync(builtRoutePath(vol.route), 'utf8');
      expect(withoutStructuredData(volHtml), vol.slug).not.toMatch(/<script\b/);
      expect(volHtml, vol.slug).toContain(`ISBN ${vol.isbn}`);
      expect(volHtml, vol.slug).toContain(vol.originalTitle);
      expect(volHtml, vol.slug).toContain('"@type":"Book"');
      expect(volHtml, vol.slug).toContain('"@type":"BookSeries"');
      expect(volHtml, vol.slug).toContain('不提供全集扫描原件或电子版下载');
    }
  });

  it('resolves every internal cross-link and /ilyenkov/works/#<id> anchor', () => {
    const series = getCollectedWorks();
    const worksHtml = readFileSync(builtRoutePath('/ilyenkov/works/'), 'utf8');
    const workAnchorIds = new Set([...worksHtml.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id));

    let internalLinkCount = 0;
    for (const vol of series.volumes) {
      for (const sec of vol.sections) {
        for (const entry of sec.entries) {
          for (const link of entry.links ?? []) {
            if (!link.href.startsWith('/')) continue;
            internalLinkCount += 1;
            const [pathname, hash] = link.href.split('#');
            expect(existsSync(builtRoutePath(pathname)), `${vol.slug}: ${link.href}`).toBe(true);
            if (pathname === '/ilyenkov/works/' && hash) {
              expect(workAnchorIds.has(hash), `missing anchor #${hash} on /ilyenkov/works/`).toBe(true);
            }
          }
        }
      }
    }
    expect(internalLinkCount).toBeGreaterThanOrEqual(25);
  });
});
