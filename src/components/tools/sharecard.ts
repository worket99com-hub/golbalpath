export type ShareCardData = { title: string; subtitle: string; lines: { label: string; value: string }[]; total: string; perPerson: string; url: string };

const INK = '#05161A';
const JADE = '#3DDC97';
const SAFFRON = '#F4B740';

export function drawShareCard(canvas: HTMLCanvasElement, d: ShareCardData): void {
  canvas.width = 1080;
  canvas.height = 1080;
  const g = canvas.getContext('2d')!;
  g.fillStyle = INK;
  g.fillRect(0, 0, 1080, 1080);

  g.strokeStyle = 'rgba(61,220,151,0.10)';
  g.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const y = 40 + i * 40;
    g.beginPath();
    g.moveTo(-20, y);
    g.bezierCurveTo(300, y - 40, 700, y + 60, 1100, y);
    g.stroke();
  }

  g.fillStyle = SAFFRON;
  g.beginPath();
  g.arc(110, 110, 16, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#FFFFFF';
  g.font = '600 40px Unbounded, sans-serif';
  g.fillText('GlobalPath', 150, 124);

  g.font = '600 56px Unbounded, sans-serif';
  g.fillText(d.title, 90, 250, 900);
  g.fillStyle = '#BFD8D1';
  g.font = '400 34px "Instrument Sans", sans-serif';
  g.fillText(d.subtitle, 90, 305, 900);

  let y = 400;
  g.font = '400 32px "Instrument Sans", sans-serif';
  for (const l of d.lines.slice(0, 8)) {
    g.fillStyle = '#CFE7DF';
    g.textAlign = 'left';
    g.fillText(l.label, 90, y, 560);
    g.fillStyle = '#FFFFFF';
    g.textAlign = 'right';
    g.fillText(l.value, 990, y);
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.beginPath();
    g.moveTo(90, y + 18);
    g.lineTo(990, y + 18);
    g.stroke();
    y += 58;
  }

  g.textAlign = 'left';
  g.fillStyle = '#CFE7DF';
  g.font = '600 34px "Instrument Sans", sans-serif';
  g.fillText('Total', 90, 930);
  g.fillStyle = JADE;
  g.textAlign = 'right';
  g.font = '600 64px Unbounded, sans-serif';
  g.fillText(d.total, 990, 940);
  g.fillStyle = '#BFD8D1';
  g.font = '400 28px "Instrument Sans", sans-serif';
  g.fillText(d.perPerson, 990, 990);
  g.textAlign = 'left';
  g.fillText(new URL(d.url).host, 90, 1030);
}

export function shareText(d: ShareCardData): string {
  return `${d.title} (${d.subtitle}): ${d.total} total, ${d.perPerson}. Apna kharcha yahan dekhein: ${d.url}`;
}

export async function downloadCard(d: ShareCardData): Promise<void> {
  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement('canvas');
  drawShareCard(canvas, d);
  const blob: Blob = await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), 'image/png'));
  const file = new File([blob], 'globalpath-kharcha.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: shareText(d) });
      return;
    } catch {
      /* fall through to download */
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
