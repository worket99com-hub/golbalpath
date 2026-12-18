import buildFx from '../../data/fx.json';
import { liveFX } from '../live-fx.client';
import { rateNote } from '../../lib/live-fx';
import type { FX } from '../../lib/money';

let fx: FX = buildFx as FX;
let fxLive = false;
import { computeTripCost, type TripInput, type TripCost } from '../../lib/cost';
import { decodeState, encodeState } from '../../lib/urlstate';
import { lineViews, barSegments, BAR_COLORS, ORIGIN_LABEL } from '../../lib/planner-view';
import { animateNumber } from '../../lib/countup';
import { formatPKR } from '../../lib/money';
import type { PlannerData } from '../../lib/planner-data';
import { downloadCard, shareText, type ShareCardData } from './sharecard';
import { STYLE_LABEL } from '../../lib/planner-view';

export type PlannerEvent = { state: TripInput; cost: TripCost; cityName: string; countryName: string };

function el(tag: string, attrs: Record<string, string> = {}, text?: string): HTMLElement {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  return e;
}

export function initPlanners(): void {
  document.querySelectorAll<HTMLElement>('[data-planner]').forEach(init);
}

function init(root: HTMLElement): void {
  const data = JSON.parse(root.querySelector('[data-planner-json]')!.textContent!) as PlannerData;
  const form = root.querySelector<HTMLFormElement>('[data-planner-form]')!;
  const cityIds = data.cities.map((c) => c.slug);
  const month = new Date().getMonth() + 1;
  let shownTotal = Number(root.querySelector<HTMLElement>('[data-total]')!.textContent!.replace(/[^0-9]/g, '')) || 0;
  let state = decodeState(location.search, cityIds, month, root.dataset.initialCity);

  const writeForm = (s: TripInput) => {
    (form.elements.namedItem('origin') as HTMLSelectElement).value = s.origin;
    (form.elements.namedItem('city') as HTMLSelectElement).value = s.city;
    (form.elements.namedItem('days') as HTMLInputElement).value = String(s.days);
    (form.elements.namedItem('travellers') as HTMLInputElement).value = String(s.travellers);
    (form.elements.namedItem('month') as HTMLSelectElement).value = String(s.month);
    form.querySelectorAll<HTMLInputElement>('input[name="style"]').forEach((r) => (r.checked = r.value === s.style));
  };

  const readForm = (): TripInput => {
    const fd = new FormData(form);
    const q = new URLSearchParams({
      o: String(fd.get('origin') ?? ''), c: String(fd.get('city') ?? ''), d: String(fd.get('days') ?? ''),
      t: String(fd.get('travellers') ?? ''), s: String(fd.get('style') ?? ''), m: String(fd.get('month') ?? ''),
    });
    return decodeState('?' + q.toString(), cityIds, month, root.dataset.initialCity);
  };

  const render = (s: TripInput, animate = false) => {
    const city = data.cities.find((c) => c.slug === s.city)!;
    const guide = data.guides.find((g) => g.country === city.country)!;
    const country = data.countries.find((c) => c.slug === city.country)!;
    const cost = computeTripCost(s, city, guide, country, fx);
    const note = root.querySelector<HTMLElement>('[data-rate-note]');
    if (note) note.textContent = rateNote(fx, fxLive);
    const lines = lineViews(cost, { estimateCity: !!city.estimate, estimateFee: !!guide.fee.estimate, originName: ORIGIN_LABEL[s.origin] });
    const segs = barSegments(cost);
    const priced = new Set(segs.map((x) => x.key));
    const list = root.querySelector('[data-lines]')!;
    list.replaceChildren(
      ...lines.map((l) => {
        const li = el('li', { 'data-line': l.key });
        const label = el('span', { class: 'label' }, l.label);
        if (priced.has(l.key)) {
          const sw = el('i', { class: 'sw' });
          sw.style.setProperty('--c', BAR_COLORS[l.key]);
          label.prepend(sw);
        }
        if (l.estimate) label.append(el('span', { class: 'est' }, 'estimate'));
        li.append(label, el('strong', {}, l.value));
        if (l.note) li.append(el('small', {}, l.note));
        return li;
      }),
    );
    const totalEl = root.querySelector<HTMLElement>('[data-total]')!;
    if (animate) animateNumber(totalEl, shownTotal, cost.totalPKR, formatPKR);
    else totalEl.textContent = formatPKR(cost.totalPKR);
    shownTotal = cost.totalPKR;
    const bar = root.querySelector<HTMLElement>('[data-bar]')!;
    const existing = new Map([...bar.querySelectorAll<HTMLElement>('[data-seg]')].map((x) => [x.dataset.key!, x]));
    bar.replaceChildren(...segs.map((x) => {
      const seg = existing.get(x.key) ?? el('span', { 'data-seg': '', 'data-key': x.key });
      seg.style.setProperty('--c', BAR_COLORS[x.key]);
      seg.style.flexGrow = String(x.pct);
      return seg;
    }));
    root.querySelector('[data-per-person]')!.textContent = `${formatPKR(cost.perPersonPKR)} per person`;
    const funds = root.querySelector<HTMLElement>('[data-funds]')!;
    funds.hidden = cost.fundsPKR === null;
    funds.textContent = cost.fundsPKR === null ? '' : `Bank statement should show at least ${formatPKR(cost.fundsPKR)}.`;
    root.querySelector<HTMLAnchorElement>('[data-next-checklist]')!.href = `/tools/checklist/?g=${city.country}-visit`;
    root.querySelector<HTMLAnchorElement>('[data-next-guide]')!.href = `/visa/${city.country}/visit/`;
    card = {
      title: `${city.name_en}, ${country.name_en}`,
      subtitle: `${s.days} days, ${s.travellers} ${s.travellers === 1 ? 'traveller' : 'travellers'}, ${STYLE_LABEL[s.style]}, from ${ORIGIN_LABEL[s.origin]}`,
      lines: lines.filter((l) => l.value !== '—').map((l) => ({ label: l.label, value: l.value })),
      total: formatPKR(cost.totalPKR),
      perPerson: `${formatPKR(cost.perPersonPKR)} per person`,
      url: `${location.origin}${location.pathname}?${encodeState(s)}`,
    };
    wa.href = `https://wa.me/?text=${encodeURIComponent(shareText(card))}`;
    const detail: PlannerEvent = { state: s, cost, cityName: city.name_en, countryName: country.name_en };
    root.dispatchEvent(new CustomEvent('planner:update', { detail }));
  };

  const onChange = () => {
    state = readForm();
    render(state, true);
    history.replaceState(null, '', `${location.pathname}?${encodeState(state)}${location.hash}`);
  };

  const share = root.querySelector<HTMLElement>('[data-share]')!;
  const btn = el('button', { type: 'button', class: 'btn', 'data-share-card': '' }, 'Card download') as HTMLButtonElement;
  const wa = el('a', { class: 'btn wa', 'data-share-wa': '', target: '_blank', rel: 'noopener' }, 'WhatsApp par bhejein') as HTMLAnchorElement;
  share.replaceChildren(btn, wa);
  let card: ShareCardData | undefined;
  btn.addEventListener('click', () => { if (card) void downloadCard(card); });

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', onChange);
  form.addEventListener('change', onChange);
  writeForm(state);
  render(state);
  void liveFX().then((r) => {
    fx = r.fx;
    fxLive = r.live;
    render(state);
  });
}
