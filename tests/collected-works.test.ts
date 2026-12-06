import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { adjacentVolumes, getCollectedWorks } from '../src/lib/collected-works';
import { builtRoutePath, withoutStructuredData } from './helpers/pages';

describe('collected works (Собрание сочинений)', () => {
  it('loads all 10 volumes with verified bibliographic facts, maintenance records and local covers', () => {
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

    // 关键核校事实保留在数据层中。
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

  it('presents reader-facing overview and volume pages without internal verification boilerplate', () => {
    const booksIndex = readFileSync(builtRoutePath('/books/'), 'utf8');
    expect(booksIndex).toContain('href="/books/sobranie-sochineniy/"');
    expect(booksIndex).toContain('伊里因科夫全集');

    const series = getCollectedWorks();
    const overviewHtml = readFileSync(builtRoutePath(series.route), 'utf8');
    const overviewMain = overviewHtml.match(/<main>([\s\S]*?)<\/main>/)![1];
    expect(withoutStructuredData(overviewHtml)).not.toMatch(/<script\b/);
    expect(overviewMain).toContain('Собрание сочинений');
    expect(overviewMain).toContain('出版社预告书目');
    expect(overviewMain).toContain('不提供全集扫描原件或电子版下载');

    // 总览页不暴露内部核校进度、扫描件状态、ISBN 与独立「缺失资料与待核事项」板块。
    for (const forbidden of ['缺失资料与待核事项', '已据实体本扫描件核对', '共收录 194 条', '核对 2025 年印次', 'ISBN 978-5-88373']) {
      expect(overviewMain, `overview should not expose ${forbidden}`).not.toContain(forbidden);
    }

    for (const vol of series.volumes) {
      expect(overviewMain, vol.slug).toContain(`href="${vol.route}"`);
      expect(existsSync(builtRoutePath(vol.route)), vol.route).toBe(true);
      const volHtml = readFileSync(builtRoutePath(vol.route), 'utf8');
      const volMain = volHtml.match(/<main>([\s\S]*?)<\/main>/)![1];
      expect(withoutStructuredData(volHtml), vol.slug).not.toMatch(/<script\b/);
      expect(volMain, vol.slug).toContain(`ISBN ${vol.isbn}`);
      expect(volMain, vol.slug).toContain(vol.originalTitle);
      expect(volMain, vol.slug).toContain('<h2 id="introduction-heading">简介</h2>');
      expect(volHtml, vol.slug).toContain('"@type":"Book"');
      expect(volHtml, vol.slug).toContain('"@type":"BookSeries"');

      // 单卷页移除核校状态、扫描件维护表述与重复版权说明。
      for (const forbidden of ['<dt>核校状态</dt>', '实体本扫描件', '不提供全集扫描原件或电子版下载', '站内关联：']) {
        expect(volMain, `${vol.slug} should not expose ${forbidden}`).not.toContain(forbidden);
      }

      if (vol.verificationStatus === 'catalog_only_pending_scan') {
        expect(volMain, vol.slug).not.toContain('<h2 id="toc-heading">目录</h2>');
        expect(volMain, vol.slug).toContain('<h2 id="version-heading">预告说明</h2>');
      } else {
        expect(volMain, vol.slug).toContain('<h2 id="toc-heading">目录</h2>');
        expect(volMain, vol.slug).toContain('<h2 id="version-heading">版本说明</h2>');
        // 核对每个篇目锚点 #p-<page> 与展开分章目录无空白条目。
        for (const sec of vol.sections) {
          for (const entry of sec.entries) {
            expect(volMain, `${vol.slug} #p-${entry.page}`).toContain(`id="p-${entry.page}"`);
          }
        }
        for (const [, subBlock] of volMain.matchAll(/<ol class="toc-sublist">([\s\S]*?)<\/ol>/g)) {
          const items = [...subBlock.matchAll(/<li class="toc-subentry">([\s\S]*?)<\/li>/g)];
          expect(items.length, vol.slug).toBeGreaterThan(0);
          for (const [, itemHtml] of items) {
            expect(itemHtml.replace(/<[^>]+>/g, '').trim().length, vol.slug).toBeGreaterThan(0);
          }
        }
      }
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
