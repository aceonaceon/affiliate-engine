import { getCollection, type CollectionEntry } from 'astro:content';
import categories from '../../data/categories.json';
import site from '../../data/site.json';

export type Post = CollectionEntry<'posts'>;
export type Category = (typeof categories)[number] & { parent?: string };
export { categories, site };

// The taxonomy lives in data/categories.json: a category with no `parent` is a hub,
// one with a `parent` is a sub-category. URLs are flat (/category/<slug>/), so moving a
// sub-category to another hub never breaks a link. Adding a line adds a category; nav,
// hub pages and breadcrumbs follow from the data.
const cats = categories as Category[];
const bySlug = new Map(cats.map((c) => [c.slug, c]));
export const getCategory = (slug: string) => bySlug.get(slug);
export const parentOf = (c: Category) => (c.parent ? bySlug.get(c.parent) : undefined);
export const hubOf = (c: Category): Category => parentOf(c) ?? c;
export const childrenOf = (c: Category) => cats.filter((x) => x.parent === c.slug);

// A post's category is its `category` front matter, else the most specific category whose
// match words appear in its keyword or title (sub-categories are tried before hubs).
export function categoryOf(post: Post): Category {
  const explicit = post.data.category && bySlug.get(post.data.category);
  if (explicit) return explicit;
  const text = `${post.data.keyword} ${post.data.title}`;
  const hit = (c: Category) => c.match.some((m) => text.includes(m));
  return cats.find((c) => c.parent && hit(c)) ?? cats.find((c) => !c.parent && hit(c)) ?? cats[0];
}

// Breadcrumb trail for a category: hub first, then the sub-category.
export const trailOf = (c: Category) => [parentOf(c), c].filter(Boolean) as Category[];

export const inCategory = (post: Post, c: Category) => {
  const own = categoryOf(post);
  return own.slug === c.slug || own.parent === c.slug;
};

export async function getPosts() {
  return (await getCollection('posts', (p) => !p.data.draft))
    .sort((a, b) => +(b.data.updatedAt ?? b.data.publishedAt) - +(a.data.updatedAt ?? a.data.publishedAt));
}

// Categories that have at least one published post (directly or through a sub-category).
// Empty ones never render, so the site never shows a thin page; a category appears with its first post.
export async function activeCategories() {
  const posts = await getPosts();
  return cats.filter((c) => posts.some((p) => inCategory(p, c)));
}

// Hubs ranked busiest first. All active hubs are listed on /categories/.
export async function allHubs() {
  const posts = await getPosts();
  return (await activeCategories())
    .filter((c) => !c.parent)
    .map((c) => ({ c, n: posts.filter((p) => inCategory(p, c)).length }))
    .sort((a, b) => b.n - a.n);
}

// Hubs for the main nav: only hubs with at least site.navMinPosts posts (a new category
// earns its place instead of showing up as a thin shell), capped at site.navMax so the
// nav always fits on a phone. Everything else stays reachable from /categories/.
export async function navHubs() {
  return (await allHubs()).filter(({ n }) => n >= site.navMinPosts).slice(0, site.navMax).map(({ c }) => c);
}

export const ymd = (d: Date) => d.toISOString().slice(0, 10);

// Chinese reads ~400 characters a minute.
export const readMinutes = (body = '') => Math.max(1, Math.round(body.replace(/\s/g, '').length / 400));

export const abs = (path: string) => new URL(path, site.url).toString();
