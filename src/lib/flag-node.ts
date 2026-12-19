/** A copy of the page's prepared flag image for a country (see FlagTemplates.astro), or null. */
export function flagNode(slug: string): HTMLImageElement | null {
  const t = document.querySelector<HTMLTemplateElement>('template[data-flag-templates]');
  const img = t?.content.querySelector(`img[data-flag="${CSS.escape(slug)}"]`);
  return img ? (img.cloneNode(true) as HTMLImageElement) : null;
}
