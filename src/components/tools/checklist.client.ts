import { buildChecklist, type Profile } from '../../lib/checklist';
import { safeStorage } from '../../lib/storage';
import type { ChecklistData } from '../../lib/checklist-data';

type Saved = { profile?: Profile; ticked?: string[] };

function el(tag: string, attrs: Record<string, string> = {}, text?: string): HTMLElement {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

export function initChecklists(): void {
  document.querySelectorAll<HTMLElement>('[data-checklist]').forEach(init);
}

function init(root: HTMLElement): void {
  const data = JSON.parse(root.querySelector('[data-checklist-json]')!.textContent!) as ChecklistData;
  const form = root.querySelector<HTMLFormElement>('[data-checklist-form]')!;
  const store = safeStorage();
  const guideSelect = form.querySelector<HTMLSelectElement>('#c-guide');
  const fromUrl = new URLSearchParams(location.search).get('g');
  let guideId = root.dataset.fixedGuide ?? (fromUrl && data.guides.some((g) => g.id === fromUrl) ? fromUrl : data.guides[0].id);
  if (guideSelect) guideSelect.value = guideId;

  const key = () => `gp-check:${guideId}`;
  const load = (): Saved => {
    try { return JSON.parse(store.get(key()) ?? '{}') as Saved; } catch { return {}; }
  };
  const save = (s: Saved) => store.set(key(), JSON.stringify(s));

  const field = <T extends HTMLElement>(name: string) => form.elements.namedItem(name) as unknown as T;
  const readProfile = (): Profile => ({
    employment: field<HTMLSelectElement>('employment').value as Profile['employment'],
    travelled: field<HTMLSelectElement>('travelled').value as Profile['travelled'],
    sponsor: field<HTMLInputElement>('sponsor').checked,
    minor: field<HTMLInputElement>('minor').checked,
  });
  const writeProfile = (p: Profile) => {
    field<HTMLSelectElement>('employment').value = p.employment;
    field<HTMLSelectElement>('travelled').value = p.travelled;
    field<HTMLInputElement>('sponsor').checked = p.sponsor;
    field<HTMLInputElement>('minor').checked = p.minor;
  };

  const render = () => {
    const guide = data.guides.find((g) => g.id === guideId)!;
    const saved = load();
    const ticked = new Set(saved.ticked ?? []);
    const items = buildChecklist(readProfile(), guide.documents, data.lib);
    const list = root.querySelector('[data-items]')!;
    list.replaceChildren(
      ...items.map((i) => {
        const li = el('li', { 'data-item': i.id });
        const label = el('label');
        const box = el('input', { type: 'checkbox' }) as HTMLInputElement;
        box.checked = ticked.has(i.id);
        box.addEventListener('change', () => {
          const s = load();
          const t = new Set(s.ticked ?? []);
          if (box.checked) t.add(i.id); else t.delete(i.id);
          save({ ...s, profile: readProfile(), ticked: [...t] });
          progress(items.map((x) => x.id));
        });
        label.append(box, el('span', { class: 'title' }, i.title_en));
        li.append(label, el('p', {}, i.note_en));
        return li;
      }),
    );
    progress(items.map((x) => x.id));
    const text = `${guide.label}: documents\n` + items.map((i, n) => `${n + 1}. ${i.title_en}`).join('\n') + `\n${location.origin}/tools/checklist/?g=${guideId}`;
    root.querySelector<HTMLAnchorElement>('[data-check-wa]')!.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  const progress = (ids: string[]) => {
    const t = new Set(load().ticked ?? []);
    const done = ids.filter((id) => t.has(id)).length;
    root.querySelector('[data-progress]')!.textContent = `${done} / ${ids.length} ready`;
  };

  const restore = () => {
    const s = load();
    if (s.profile) writeProfile(s.profile);
  };

  form.addEventListener('change', (e) => {
    if (e.target === guideSelect) {
      guideId = guideSelect!.value;
      restore();
    } else {
      save({ ...load(), profile: readProfile() });
    }
    render();
  });
  root.querySelector('[data-print]')!.addEventListener('click', () => window.print());
  restore();
  render();
}
