import { flagNode } from '../../lib/flag-node';
import buildFx from '../../data/fx.json';
import { compareRows, parseCompareQuery, type CompareData, type Purpose, type CompareRow } from '../../lib/compare';
import { liveFX } from '../live-fx.client';
import { rateNote } from '../../lib/live-fx';
import type { FX } from '../../lib/money';

function cellHTML(c: { text: string; sub?: string; href?: string }) {
  const td = document.createElement('td');
  if (c.href) {
    const a = document.createElement('a');
    a.href = c.href;
    a.textContent = c.text;
    if (/^https?:/.test(c.href)) { a.target = '_blank'; a.rel = 'noopener'; }
    td.append(a);
  } else td.append(c.text);
  if (c.sub) {
    const s = document.createElement('small');
    s.textContent = c.sub;
    td.append(s);
  }
  return td;
}

export function initCompare(root: HTMLElement) {
  const data = JSON.parse(root.dataset.compare!) as CompareData;
  const slugs = data.countries.map((c) => c.slug);
  const selects = [...root.querySelectorAll<HTMLSelectElement>('[data-pick]')];
  const radios = [...root.querySelectorAll<HTMLInputElement>('input[name="cmp-purpose"]')];
  const head = root.querySelector<HTMLTableRowElement>('[data-head]')!;
  const body = root.querySelector<HTMLTableSectionElement>('[data-body]')!;
  const note = root.querySelector<HTMLElement>('[data-rate-note]')!;
  let fx = buildFx as FX;
  let live = false;
  let state = parseCompareQuery(location.search, slugs);

  const sync = () => {
    selects.forEach((s, i) => (s.value = state.slugs[i] ?? ''));
    radios.forEach((r) => (r.checked = r.value === state.purpose));
  };
  const render = () => {
    const rows: CompareRow[] = compareRows(state.slugs, state.purpose, data, fx, new Date().getMonth() + 1);
    const th = (t: string) => { const e = document.createElement('th'); e.scope = 'col'; e.textContent = t; return e; };
    head.replaceChildren(th(''), ...state.slugs.map((s) => {
      const cell = th(data.countries.find((c) => c.slug === s)?.name_en ?? s);
      const flag = flagNode(s);
      if (flag) cell.prepend(flag);
      return cell;
    }));
    body.replaceChildren(...rows.map((r) => {
      const tr = document.createElement('tr');
      tr.dataset.row = r.key;
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = r.label;
      tr.append(label, ...r.cells.map(cellHTML));
      return tr;
    }));
    note.textContent = rateNote(fx, live);
  };
  const onChange = () => {
    const chosen = [...new Set(selects.map((s) => s.value).filter(Boolean))];
    const purpose = (radios.find((r) => r.checked)?.value ?? 'visit') as Purpose;
    state = parseCompareQuery(`?c=${chosen.join(',')}&p=${purpose}`, slugs);
    sync();
    history.replaceState(null, '', `${location.pathname}?c=${state.slugs.join(',')}&p=${state.purpose}`);
    render();
  };
  root.addEventListener('change', onChange);
  sync();
  render();
  void liveFX().then((r) => { fx = r.fx; live = r.live; render(); });
}
