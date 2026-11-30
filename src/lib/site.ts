import { getCollection, type CollectionEntry } from 'astro:content';
import categories from '../../data/categories.json';
import site from '../../data/site.json';

export type Post = CollectionEntry<'posts'>;
export type Category = (typeof categories)[number];
export { categories, site };

// A post's category is its `category` front matter, else the first category whose
// match words appear in its keyword or title. New posts get a category with no extra work.
export function categoryOf(post: Post): Category {
  const explicit = post.data.category && categories.find((c) => c.slug === post.data.category);
  if (explicit) return explicit;
  const text = `${post.data.keyword} ${post.data.title}`;
  return categories.find((c) => c.match.some((m) => text.includes(m))) ?? categories[categories.length - 1];
}

export async function getPosts() {
  return (await getCollection('posts', (p) => !p.data.draft))
    .sort((a, b) => +(b.data.updatedAt ?? b.data.publishedAt) - +(a.data.updatedAt ?? a.data.publishedAt));
}

export const ymd = (d: Date) => d.toISOString().slice(0, 10);

// Chinese reads ~400 characters a minute.
export const readMinutes = (body = '') => Math.max(1, Math.round(body.replace(/\s/g, '').length / 400));

export const abs = (path: string) => new URL(path, site.url).toString();

// Categories that have at least one published post. Nav, home and category pages use
// this, so an empty category never shows up as a thin page; it appears with its first post.
export async function activeCategories() {
  const posts = await getPosts();
  return categories.filter((c) => posts.some((p) => categoryOf(p).slug === c.slug));
}
