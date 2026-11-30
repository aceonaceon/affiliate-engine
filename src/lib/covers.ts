import type { ImageMetadata } from 'astro';

// A post's cover is src/assets/covers/<post id>.(webp|jpg|jpeg|png) if that file exists.
// Dropping a file in is the whole workflow; posts without one get the drawn fallback.
const files = import.meta.glob<{ default: ImageMetadata }>('../assets/covers/*.{webp,jpg,jpeg,png}', { eager: true });
const byId = new Map(Object.entries(files).map(([path, mod]) => [path.split('/').pop()!.replace(/\.\w+$/, ''), mod.default]));
export const coverOf = (id: string) => byId.get(id);
