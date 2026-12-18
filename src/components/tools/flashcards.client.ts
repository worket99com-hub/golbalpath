type Q = { q_en: string; checks_en: string; how_en: string; avoid_en: string };

/** Flip-card practice: one question at a time, guidance on the back, arrows and buttons to move. */
export function initFlashcards(root: HTMLElement) {
  const qs = JSON.parse(root.querySelector('[data-questions]')!.textContent!) as Q[];
  const card = root.querySelector<HTMLElement>('[data-card]')!;
  const flip = root.querySelector<HTMLButtonElement>('[data-flip]')!;
  const set = (sel: string, text: string) => { root.querySelector(sel)!.textContent = text; };
  let i = 0;
  const show = () => {
    const q = qs[i];
    card.classList.remove('flipped');
    flip.textContent = 'Show guidance';
    set('[data-counter]', `${i + 1} / ${qs.length}`);
    set('[data-card-q]', q.q_en);
    set('[data-card-checks]', q.checks_en);
    set('[data-card-how]', q.how_en);
    set('[data-card-avoid]', q.avoid_en);
  };
  const move = (d: number) => { i = (i + d + qs.length) % qs.length; show(); };
  flip.addEventListener('click', () => {
    const on = card.classList.toggle('flipped');
    flip.textContent = on ? 'Show question' : 'Show guidance';
  });
  root.querySelector('[data-next]')!.addEventListener('click', () => move(1));
  root.querySelector('[data-prev]')!.addEventListener('click', () => move(-1));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') move(1);
    else if (e.key === 'ArrowLeft') move(-1);
  });
  root.tabIndex = -1;
  root.hidden = false;
  show();
}
