import { toPlainWords } from '../platform/index.js';

export function slugify(text: string): string {
  return toPlainWords(text).replaceAll(' ', '-');
}
