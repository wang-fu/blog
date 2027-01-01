
const { default: axios } = require('axios');
const fs = require('fs');
const path = require('path');

const SITE = 'https://imwangfu.com';
// 百度普通收录 API 每天只有 10 条配额，超出时整批返回 400 over quota、一条都不收。
// 所以只推最近发布的文章，并留出余量给站长后台手动提交。
const MAX_PUSH = 8;
const RECENT_DAYS = 7;

module.exports = (options, ctx) => {

  return {
    name: 'baidu-seo',
    async generated(pagePaths, pages) {
      const posts = ctx.pages.concat(ctx.siteConfig.themeConfig.standalonePosts)
        .filter(item => item.frontmatter.blog)
        .map(item => ({
          url: SITE + (item._permalink || item.path),
          time: new Date(item.frontmatter.date || 0).getTime() || 0
        }));

      // site.txt 保留全量列表，可作为文本 sitemap 在站长后台提交
      const allUrls = [SITE, ...posts.map(p => p.url)];
      fs.writeFileSync(path.resolve('./docs/.vuepress/dist', 'site.txt'), allUrls.join('\n'));

      const token = process.env.BAIDU_PUSH_TOKEN;
      if (!token) {
        console.log('[Baidu SEO] 未设置 BAIDU_PUSH_TOKEN，跳过推送');
        return;
      }

      const since = Date.now() - RECENT_DAYS * 24 * 3600 * 1000;
      const recent = posts
        .filter(p => p.time >= since)
        .sort((a, b) => b.time - a.time)
        .slice(0, MAX_PUSH)
        .map(p => p.url);

      if (recent.length === 0) {
        console.log(`[Baidu SEO] 最近 ${RECENT_DAYS} 天没有新文章，跳过推送`);
        return;
      }

      try {
        const res = await axios.post(
          `http://data.zz.baidu.com/urls?site=${SITE}&token=${token}`,
          recent.join('\n'),
          { headers: { 'Content-Type': 'text/plain' }, timeout: 10000 }
        );
        console.log('[Baidu SEO] 推送', recent.length, '条:', res.data);
      } catch (err) {
        const detail = err.response ? JSON.stringify(err.response.data) : err.message;
        console.log('[Baidu SEO] 推送失败（不影响构建）:', detail);
      }
    }
  }
}
