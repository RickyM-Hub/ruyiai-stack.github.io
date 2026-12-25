import { articles } from "./site.js";

const cache = new Map();
export function articlePath(item, english, archive = false) {
  if (english) return item.markdownUrl.replace(/\.md$/, ".en.md");
  return archive && item.archiveUrl ? item.archiveUrl : item.markdownUrl;
}

async function loadText(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.text();
}

export async function loadArticle(item, english, archive = false) {
  const path = articlePath(item, english, archive);
  if (!cache.has(path)) cache.set(path, loadText(path));
  try {
    const text = await cache.get(path);
    return { text, path };
  } catch (error) {
    cache.delete(path);
    if (english) return loadArticle(item, false, archive);
    throw error;
  }
}

const byPath = new Map();
for (const item of Object.values(articles)) {
  for (const english of [false, true])
    byPath.set(new URL(articlePath(item, english), document.baseURI).pathname, item.id);
}
export function articleId(url) {
  return url.origin === location.origin ? byPath.get(url.pathname) : undefined;
}
