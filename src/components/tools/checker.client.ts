import buildFx from '../../data/fx.json';
import { scoreFile, questionsFor, PAKISTAN_GUIDE, type Answers, type CheckerGuide, type Purpose, type Result } from '../../lib/checker';
import { COPY, fill, type Lang, type QuestionId } from '../../lib/checker-copy';
import { formatPKR, type FX } from '../../lib/money';
import { safeStorage } from '../../lib/storage';
import type { City, Country } from '../../lib/schemas';
import { liveFX } from '../live-fx.client';
import { flagNode } from '../../lib/flag-node';

type Data = { countries: Country[]; guides: CheckerGuide[]; cities: City[]; docs: Record<string, string> };
type Raw = Partial<Record<QuestionId, string>> & { ties?: string[] };

const LANG_KEY = 'gp-checker-lang';
const ORDER: Purpose[] = ['visit', 'study', 'work'];
const MULTI: QuestionId[] = ['ties'];
const FREE: QuestionId[] = ['savings', 'ties'];

/** Rupees typed any way ("Rs 2,50,000", "250000 ") as a whole number; empty is 0. */
export function parseRupees(text: string): number {
  const digits = text.replace(/[^\d]/g, '');
  return digits ? Number(digits) : 0;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, string> = {}, ...kids: (Node | string)[]) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.append(...kids);
  return e;
}

export function initChecker(root: HTMLElement) {
  const data = JSON.parse(root.dataset.checker!) as Data;
  const store = safeStorage();
  const stage = root.querySelector<HTMLElement>('[data-stage]')!;
  const nav = root.querySelector<HTMLElement>('[data-nav]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-next]')!;
  const back = root.querySelector<HTMLButtonElement>('[data-back]')!;
  const restart = root.querySelector<HTMLButtonElement>('[data-restart]')!;
  const bar = root.querySelector<HTMLElement>('[data-progress] span')!;
  const langButtons = [...root.querySelectorAll<HTMLButtonElement>('[data-lang] button')];

  let lang: Lang = store.get(LANG_KEY) === 'ru' ? 'ru' : 'en';
  let fx = buildFx as FX;
  let raw: Raw = {};
  let current: QuestionId = 'country';
  let result = false;

  const c = () => COPY[lang];
  const purposesFor = (country?: string) => ORDER.filter((p) => data.guides.some((g) => g.country === country && g.purpose === p));
  const partial = (): Partial<Answers> => ({ purpose: raw.purpose as Purpose | undefined, employment: raw.employment as Answers['employment'] | undefined });
  const list = () => questionsFor(partial()) as QuestionId[];
  const answered = (q: QuestionId) => FREE.includes(q) || raw[q] !== undefined;

  function answers(): Answers {
    const ties = raw.ties ?? [];
    return {
      country: raw.country!, purpose: raw.purpose as Purpose, employment: raw.employment as Answers['employment'],
      years: raw.years as Answers['years'], income: raw.income as Answers['income'], savingsPKR: parseRupees(raw.savings ?? ''),
      seasoned: raw.seasoned === 'yes', days: raw.days ? (Number(raw.days) as Answers['days']) : undefined,
      travelled: raw.travelled as Answers['travelled'], refusals: raw.refusals as Answers['refusals'],
      family: ties.includes('family'), property: ties.includes('property'), payer: raw.payer as Answers['payer'],
      admission: raw.admission as Answers['admission'], english: raw.english as Answers['english'], jobOffer: raw.jobOffer === 'yes',
    };
  }

  function options(q: QuestionId): [string, string][] {
    if (q === 'country') return data.countries.map((x) => [x.slug, x.name_en]);
    if (q === 'purpose') return purposesFor(raw.country).map((p) => [p, c().questions.purpose.options![p]]);
    return Object.entries(c().questions[q].options ?? {});
  }

  function syncButtons() {
    const qs = list();
    const last = qs.indexOf(current) === qs.length - 1;
    next.hidden = result;
    restart.hidden = !result;
    back.hidden = !result && qs.indexOf(current) === 0;
    back.textContent = c().ui.back;
    restart.textContent = c().ui.start_again;
    next.disabled = !answered(current);
    next.textContent = current === 'ties' && !(raw.ties ?? []).length ? c().ui.skip_none : last ? c().ui.see_result : c().ui.next;
    const i = result ? qs.length : qs.indexOf(current);
    bar.style.setProperty('--p', `${Math.round((i / qs.length) * 100)}%`);
  }

  function step(dir: number) {
    const q = current;
    const copy = c().questions[q];
    const qs = list();
    const card = el('div', { class: `card ${dir > 0 ? 'in-fwd' : dir < 0 ? 'in-back' : ''}`, 'data-step': '', 'data-q': q });
    const title = el('h2', { 'data-q-text': '', tabindex: '-1' }, copy.q);
    card.append(el('p', { class: 'count' }, fill(c().ui.step_of, { n: String(qs.indexOf(q) + 1), total: String(qs.length) })), title);
    if (copy.hint) card.append(el('p', { class: 'hint' }, copy.hint));
    if (q === 'savings') {
      const input = el('input', { class: 'money', name: 'q-savings', inputmode: 'numeric', autocomplete: 'off', placeholder: c().ui.savings_placeholder, 'aria-label': copy.q });
      input.value = raw.savings ?? '';
      const echo = el('p', { class: 'echo', 'aria-live': 'polite' });
      const show = () => { echo.textContent = input.value.trim() ? formatPKR(parseRupees(input.value)) : ''; };
      input.addEventListener('input', () => { raw.savings = input.value; show(); });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(1); } });
      show();
      card.append(input, echo);
    } else {
      const multi = MULTI.includes(q);
      const box = el('div', { class: `opts${q === 'country' ? ' grid' : ''}`, role: multi ? 'group' : 'radiogroup', 'aria-label': copy.q });
      for (const [value, label] of options(q)) {
        const input = el('input', { type: multi ? 'checkbox' : 'radio', name: `q-${q}`, value });
        input.checked = multi ? (raw.ties ?? []).includes(value) : raw[q] === value;
        input.addEventListener('change', () => {
          if (multi) raw.ties = [...box.querySelectorAll<HTMLInputElement>('input:checked')].map((x) => x.value);
          else raw[q] = value;
          if (q === 'country' && raw.purpose && !purposesFor(raw.country).includes(raw.purpose as Purpose)) delete raw.purpose;
          syncButtons();
        });
        const flag = q === 'country' ? flagNode(value) : null;
        box.append(el('label', { class: 'opt' }, input, el('span', {}, ...(flag ? [flag] : []), label)));
      }
      card.append(box);
    }
    stage.replaceChildren(card);
    syncButtons();
    if (dir !== 0) title.focus({ preventScroll: true });
  }

  function gapItem(r: Result, g: Result['gaps'][number]) {
    const a = answers();
    const text = c().gaps[g.id];
    const li = el('li', {}, el('strong', {}, text.what), el('p', {}, text.fix));
    const docs = el('p', { class: 'docs' }, `${c().ui.docs}: `);
    g.docs.forEach((d, i) => {
      const name = data.docs[d] ?? d;
      docs.append(PAKISTAN_GUIDE[d] ? el('a', { href: PAKISTAN_GUIDE[d] }, name) : name, i < g.docs.length - 1 ? ', ' : '');
    });
    docs.append(' · ', el('a', { href: `/visa/${a.country}/${a.purpose}/#documents` }, c().ui.read_guide));
    li.append(docs);
    return li;
  }

  function showResult() {
    const a = answers();
    const guide = data.guides.find((g) => g.country === a.country && g.purpose === a.purpose)!;
    const country = data.countries.find((x) => x.slug === a.country)!;
    const city = data.cities.find((x) => x.slug === guide.main_city) ?? data.cities.find((x) => x.country === a.country);
    const r = scoreFile(a, { guide, country, city }, fx, new Date().getMonth() + 1);
    const u = c().ui;
    const card = el('div', { class: 'card result in-fwd', 'data-result': '', 'aria-live': 'polite' });
    const title = el('h2', { class: `band-${r.band}`, 'data-band': '', tabindex: '-1' }, c().bands[r.band]);
    const meter = el('div', { class: 'meter', role: 'img', 'aria-label': c().bands[r.band] }, el('div', { class: 'fill', style: `--s:${Math.max(4, r.score)}%` }));
    card.append(
      el('p', { class: 'kicker' }, u.your_file), title, meter,
      el('div', { class: 'scale', 'aria-hidden': 'true' }, el('span', {}, c().bands.weak), el('span', {}, c().bands.fair), el('span', {}, c().bands.strong)),
      el('p', { class: 'disc', 'data-disclaimer': '' }, u.disclaimer),
    );
    if (r.neededPKR !== null) card.append(el('p', { class: 'money-line', 'data-needed': '' }, fill(u.needed, { amount: formatPKR(r.neededPKR) })));
    card.append(el('p', { class: 'money-line', 'data-have': '' }, fill(u.have, { amount: formatPKR(a.savingsPKR) })));
    if (r.refusal) card.append(el('p', { class: 'money-line', 'data-refusal': '' }, fill(u.refusal_context, { year: String(r.refusal.year), rate: String(Math.round(r.refusal.rate * 100)) })));
    card.append(el('h3', {}, u.fixes));
    if (r.gaps.length) card.append(el('ol', { class: 'gaps', 'data-gaps': '' }, ...r.gaps.map((g) => gapItem(r, g))));
    else card.append(el('p', { 'data-gaps': '' }, u.no_gaps));
    if (r.notes.length) card.append(el('ul', { class: 'notes', 'data-notes': '' }, ...r.notes.map((n) => el('li', {}, c().notes[n]))));
    card.append(el('h3', {}, u.factors), el('ul', { class: 'factors', 'data-factors': '' }, ...r.factors.map((f) => {
      const ok = f.points / f.max >= 0.6;
      return el('li', { class: ok ? 'ok' : 'low' }, el('span', {}, el('span', { class: 'mark', 'aria-hidden': 'true' }, ok ? '✓' : '✗'), c().factors[f.id]), el('span', {}, fill(u.pts, { p: String(f.points), m: String(f.max) })));
    })));
    card.append(el('h3', {}, u.more), el('p', { class: 'next-links' }, el('a', { href: '/tools/checklist/' }, u.checklist), el('a', { href: '/tools/interview-practice/' }, u.practice)));
    stage.replaceChildren(card);
    syncButtons();
    title.focus({ preventScroll: true });
    card.scrollIntoView({ block: 'start' });
  }

  function go(dir: number) {
    if (result) {
      if (dir < 0) { result = false; step(-1); }
      return;
    }
    const qs = list();
    const i = qs.indexOf(current);
    if (dir > 0) {
      if (!answered(current)) return;
      if (i === qs.length - 1) { result = true; showResult(); return; }
      current = qs[i + 1];
    } else if (i > 0) current = qs[i - 1];
    step(dir);
  }

  function setLang(l: Lang, save: boolean) {
    lang = l;
    if (save) store.set(LANG_KEY, l);
    langButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.value === l)));
    root.setAttribute('lang', l === 'ru' ? 'ur-Latn' : 'en');
    document.querySelectorAll<HTMLElement>('[data-lang-block]').forEach((b) => { b.hidden = b.dataset.langBlock !== l; });
    if (result) showResult(); else step(0);
  }

  next.addEventListener('click', () => go(1));
  back.addEventListener('click', () => go(-1));
  restart.addEventListener('click', () => { raw = {}; result = false; current = 'country'; step(-1); });
  langButtons.forEach((b) => b.addEventListener('click', () => setLang(b.value as Lang, true)));
  nav.hidden = false;
  setLang(lang, false);
  void liveFX().then((r) => { fx = r.fx; if (result) showResult(); });
}
