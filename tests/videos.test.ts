import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getVideos, VideoMetaSchema } from '../src/lib/videos';
import { builtRoutePath, routeExists, withoutStructuredData } from './helpers/pages';

const builtPage = (route: string): string => readFileSync(builtRoutePath(route), 'utf8');
const mainContent = (html: string): string => html.match(/<main>([\s\S]*?)<\/main>/)![1];
const textContent = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

describe('video section and episode 001', () => {
  it('loads valid public video episodes from editorial/videos while preserving maintenance records', async () => {
    const videos = await getVideos();
    expect(videos.length).toBeGreaterThan(0);
    const ep1 = videos.find((video) => video.id === '001-who-is-ilyenkov');
    expect(ep1).toBeDefined();
    expect(ep1!.episode).toBe(1);
    expect(ep1!.title).toBe('伊里因科夫是谁？');
    expect(ep1!.credits).toBe('中文伊里因科夫小组');
    expect(ep1!.duration).toBe('33:50.7');
    expect(ep1!.displayDuration).toBe('33:51');
    expect(ep1!.chaptersWithAnchors).toHaveLength(8);
    expect(ep1!.visualAssets.photos).toHaveLength(19);
    expect(ep1!.visualAssets.documents).toHaveLength(11);
    expect(existsSync(path.join(process.cwd(), 'public', ep1!.cover.src.slice(1)))).toBe(true);

    // 确认所有配置了缩略图的素材文件真实存在
    for (const item of [...ep1!.visualAssets.photos, ...ep1!.visualAssets.documents]) {
      if (item.thumb) {
        expect(existsSync(path.join(process.cwd(), 'public', item.thumb.src.slice(1))), item.id).toBe(true);
      }
    }
  });

  it('validates optional publication fields without requiring premature bilibili links', () => {
    const raw = JSON.parse(
      readFileSync(path.join(process.cwd(), 'editorial', 'videos', '001-who-is-ilyenkov', 'meta.json'), 'utf8'),
    );
    expect(VideoMetaSchema.safeParse(raw).success).toBe(true);
    expect(VideoMetaSchema.safeParse({
      ...raw,
      published: '2026-12-10',
      bilibili: { ...raw.bilibili, url: 'https://www.bilibili.com/video/BV1xx411c7mD/', bvid: 'BV1xx411c7mD' },
    }).success).toBe(true);
    expect(VideoMetaSchema.safeParse({
      ...raw,
      bilibili: { ...raw.bilibili, bvid: 'INVALID' },
    }).success).toBe(false);
  });

  it('builds the video index and marks the current navigation section', () => {
    expect(routeExists('/videos/')).toBe(true);
    const html = builtPage('/videos/');
    const nav = html.match(/<nav\b[^>]*aria-label="主要导航"[^>]*>([\s\S]*?)<\/nav>/)![1];
    expect(nav).toContain('href="/videos/" aria-current="page"');
    const main = mainContent(html);
    const text = textContent(main);

    expect(text).toContain('伊里因科夫及其相关研究视频');
    expect(text).toContain('第 1 期 · 33:51');
    expect(text).toContain('伊里因科夫是谁？');
    expect(text).toContain('介绍伊里因科夫的生平、哲学思想及其主要研究工作。');
    expect(text).not.toContain('视频 · 完整文稿 · 参考文献');
    expect(main).toContain('class="record__title"');
    expect(main).toContain('class="record__original"');
    expect(main).toContain('class="record__summary"');
    expect(main.indexOf('class="record__title"')).toBeLessThan(main.indexOf('class="record__original"'));
    expect(main.indexOf('class="record__original"')).toBeLessThan(main.indexOf('class="record__summary"'));
    expect(main).toContain('href="/videos/001-who-is-ilyenkov/"');
    expect(main).toContain('/videos/001-who-is-ilyenkov/cover-16x9.png');

    // 不展示内部制作编号、不设单独原图查看入口；已发布后展示发布日期
    expect(main).not.toContain('ILY-064');
    expect(main).not.toContain('学术出版物式');
    expect(main).not.toContain('cover-lightbox');
    expect(main).toContain('<time datetime="2026-12-06">2026-12-06</time>');
    expect(withoutStructuredData(html)).not.toMatch(/<script\b|<astro-island\b/);
  });

  it('builds the episode 001 overview as a clean public publication page without internal production jargon', () => {
    const route = '/videos/001-who-is-ilyenkov/';
    expect(existsSync(builtRoutePath(route))).toBe(true);
    const html = builtPage(route);
    const main = mainContent(html);
    const text = textContent(main);

    expect(text).toContain('伊里因科夫是谁？');
    expect(text).toContain('中文伊里因科夫小组');
    expect(text).toContain('33:51');
    expect(main).toContain('<time datetime="2026-12-06">2026-12-06</time>');
    expect(main).toContain('/videos/001-who-is-ilyenkov/cover-16x9.png');
    expect(main).toContain('class="video-entrances"');
    expect(main).not.toContain('class="page-outline"');
    expect(main).toContain('href="https://www.bilibili.com/video/BV1GwC5znEwb/"');
    expect(text).toContain('前往哔哩哔哩');
    expect(text).not.toContain('BV1GwC5znEwb');

    // 公开页面不暴露内部制作编号、封面方案名、帧数、技术参数、音乐截取区间与时间轴偏移
    for (const forbidden of [
      'ILY-064',
      '学术出版物式',
      '60921',
      '1280×720',
      '30 fps',
      '52.5 秒',
      '37.3 秒',
      '00:00.00–00:51.60',
      '00:15.00–02:41.00',
      'Agent 辅助制作',
    ]) {
      expect(text, `public episode page should not expose ${forbidden}`).not.toContain(forbidden);
    }

    // 八章时间戳及片头片尾
    for (const stamp of ['00:00', '00:52', '01:46', '03:47', '08:28', '17:43', '22:36', '27:31', '32:21', '33:13']) {
      expect(text, stamp).toContain(stamp);
    }

    // 两首音乐署名（正文不配乐）
    expect(text).toContain('Mansun — Soundtrack 4 2 Lovers');
    expect(text).not.toContain('Richard Wagner');
    expect(text).toContain('fingerspit — The Red Strings Club');

    // 子页链接与纯静态边界
    expect(main).toContain('href="/videos/001-who-is-ilyenkov/script/"');
    expect(main).toContain('href="/videos/001-who-is-ilyenkov/sources/"');
    expect(withoutStructuredData(html)).not.toMatch(/<script\b|<astro-island\b/);
    const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(([, content]) => JSON.parse(content));
    const videoObject = ldBlocks
      .flatMap((block) => block['@graph'] ?? [])
      .find((node: Record<string, unknown>) => node['@type'] === 'VideoObject');
    expect(videoObject).toBeDefined();
    expect(videoObject.uploadDate).toBe('2026-12-06T00:00:00Z');
  });

  it('builds the verbatim script reading page with all 8 chapter headings matching overview anchor links', () => {
    const route = '/videos/001-who-is-ilyenkov/script/';
    expect(existsSync(builtRoutePath(route))).toBe(true);
    const html = builtPage(route);
    expect(html).toContain('class="reading-page"');
    expect(html).toContain('section-layout--reading');
    expect(html).toContain('section-layout__toc');
    expect(html).toContain('class="reading-outline"');

    const rawScript = readFileSync(
      path.join(process.cwd(), 'editorial', 'videos', '001-who-is-ilyenkov', 'script.md'),
      'utf8',
    );
    const headings = [...rawScript.matchAll(/^## (.+)$/gm)].map(([, h]) => h.trim());
    expect(headings).toHaveLength(8);
    const overviewHtml = builtPage('/videos/001-who-is-ilyenkov/');
    const main = textContent(mainContent(html));
    for (const heading of headings) {
      expect(main, heading).toContain(heading);
      expect(html, `script heading id for ${heading}`).toContain(`id="${heading}"`);
      expect(overviewHtml, `overview anchor for ${heading}`).toContain(`/videos/001-who-is-ilyenkov/script/#${encodeURIComponent(heading)}`);
    }
    expect(main).toContain('一个人是怎样学会思维的？');
    expect(main).toContain('感谢观看。');
  });

  it('builds the 4-part references and visual sources page with verified collected-works anchors and no internal IDs', async () => {
    const route = '/videos/001-who-is-ilyenkov/sources/';
    expect(existsSync(builtRoutePath(route))).toBe(true);
    const html = builtPage(route);
    const main = mainContent(html);
    const text = textContent(main);

    // 四部分结构及 4 项均匀目录（无空白条目）
    const outline = main.match(/<details class="page-outline">([\s\S]*?)<\/details>/)![1];
    expect([...outline.matchAll(/<li><a href="#([^"]+)">([^<]+)<\/a><\/li>/g)].map(([, id, label]) => [id, label]))
      .toEqual([
        ['references-heading', '参考文献'],
        ['further-reading-heading', '延伸阅读'],
        ['visual-assets-heading', '历史图像与文献素材'],
        ['music-heading', '音乐'],
      ]);

    // 公开界面不暴露内部素材编号或内部合成名或剪辑时间区间
    for (const forbidden of ['ILY-052', 'ILY-064', 'LIT-001', 'LIT-005', 'Episode001FullWithMusic', '00:00.00–00:51.60', '/Users/']) {
      expect(html, `sources page should not expose ${forbidden}`).not.toContain(forbidden);
    }

    // 站内全集篇目锚点、作品目录锚点与既有书籍/译文路由全部真实存在
    const ep1 = (await getVideos()).find((v) => v.id === '001-who-is-ilyenkov')!;
    const allLinks = [
      ...ep1.references.flatMap((g) => g.items.flatMap((i) => i.links ?? [])),
      ...(ep1.furtherReading ?? []).flatMap((i) => i.links ?? []),
      ...ep1.visualAssets.documents.flatMap((d) => d.links ?? []),
    ];
    let collectedWorksAnchorCount = 0;
    for (const link of allLinks) {
      if (!link.href.startsWith('/')) continue;
      const [pathname, hash] = link.href.split('#');
      expect(existsSync(builtRoutePath(pathname)), link.href).toBe(true);
      if (hash) {
        const targetHtml = builtPage(pathname);
        expect(targetHtml, `missing anchor #${hash} on ${pathname}`).toContain(`id="${hash}"`);
        if (pathname.startsWith('/books/sobranie-sochineniy/')) collectedWorksAnchorCount += 1;
      }
    }
    expect(collectedWorksAnchorCount).toBeGreaterThanOrEqual(10);

    // 现代出版物内页不展示缩略图，历史照片与旧版书影展示低分辨率缩略图
    expect(main).toContain('/videos/001-who-is-ilyenkov/thumbs/photo-01.jpg');
    expect(main).toContain('/videos/001-who-is-ilyenkov/thumbs/doc-1960-capital-cover.jpg');
    expect(text).toContain('不构成任何素材授权或版权声明');
    expect(withoutStructuredData(html)).not.toMatch(/<script\b|<astro-island\b/);
  });
});
