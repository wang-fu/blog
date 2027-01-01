const fs = require('fs')
const path = require('path')
const { load } = require('cheerio')

// Index static articles without registering a VuePress route that would overwrite their HTML.
module.exports = ['halo-steward.html'].map(file => {
  const html = fs.readFileSync(path.join(__dirname, 'public', file), 'utf8')
  const $ = load(html)
  const article = JSON.parse($('script[type="application/ld+json"]').first().text())
  const url = `/${file}`
  if (article['@type'] !== 'BlogPosting' || new URL(article.url).pathname !== url) {
    throw new Error(`Invalid standalone article metadata: ${file}`)
  }
  return {
    title: article.headline,
    path: url,
    relativePath: file,
    standalone: true,
    frontmatter: {
      blog: true,
      title: article.headline,
      date: article.datePublished,
      updated: article.dateModified,
      description: article.description,
      tags: article.keywords
    }
  }
})
