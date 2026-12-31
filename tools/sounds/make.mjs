// Prepares the recordings in src/content/sounds from the originals: cuts the stretch that is used, brings every one
// to the same loudness, and packs it as Opus. Not shipped with the extension; needs ffmpeg.
//   node tools/sounds/make.mjs <folder with the originals>
// What to cut from what is in sources.json next to this file:
//   { "out": "rain.ogg", "file": "original name", "from": 12, "long": 30, "kind": "bed" | "shot" }
// and optionally "filter" (an ffmpeg audio filter put in first), "level" (average dB for a bed), "head" and
// "tail" (seconds of fade at the start and the end of a shot), "keep" (do not trim the quiet start of a shot).
// A bed is a stretch that goes round and round: it is set to an average level. A shot is one sound: silence is
// trimmed, its end is faded, it is set by its peak, and it is folded to one channel, since the extension places
// it left or right itself.
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const raw = process.argv[2];
const out = join(here, '../../src/content/sounds');
if (!raw) { console.error('usage: node tools/sounds/make.mjs <folder with the originals>'); process.exit(1); }
mkdirSync(out, { recursive: true });
const ffmpeg = (args) => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' });
// ffmpeg reports loudness on its error stream.
const measure = (args, filter) => {
  let text = '';
  try { execFileSync('ffmpeg', ['-hide_banner', '-nostdin', ...args, '-af', `${filter},volumedetect`, '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' }); } catch (error) { text = String(error.stderr || ''); }
  if (!text) text = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostdin ${args.map((a) => `'${String(a).replace(/'/g, "'\\''")}'`).join(' ')} -af '${filter},volumedetect' -f null - 2>&1`], { encoding: 'utf8' });
  return { mean: +/mean_volume: (-?[\d.]+) dB/.exec(text)[1], peak: +/max_volume: (-?[\d.]+) dB/.exec(text)[1] };
};

for (const item of JSON.parse(readFileSync(join(here, 'sources.json'), 'utf8'))) {
  const cut = ['-ss', String(item.from || 0), ...(item.long ? ['-t', String(item.long)] : []), '-i', join(raw, item.file)];
  if (item.kind !== 'bed') cut.push('-ac', '1');
  const bed = item.kind === 'bed';
  // Rumble below what a speaker can give only eats headroom. A shot keeps its low end: that is the thump.
  let shape = bed ? 'highpass=f=70' : 'highpass=f=30';
  if (!bed && !item.keep) shape += ',silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.01';
  if (item.filter) shape += `,${item.filter}`;
  const long = item.long || 0;
  const fade = bed ? `afade=t=in:d=0.03,afade=t=out:st=${Math.max(0, long - 0.03)}:d=0.03` : `afade=t=in:d=${item.head || 0.004}${long ? `,afade=t=out:st=${Math.max(0, long - (item.tail || 0.25))}:d=${item.tail || 0.25}` : ''}`;
  // Measured as it will be heard, fades and all: a click at the very edge of the cut must not pass for the peak.
  const now = measure(cut, `${shape},${fade}`);
  // A bed sits at an average of -23 dB unless that would push its peaks past -2 dB; a shot peaks at -3 dB.
  // The limiter after it catches what packing the sound adds back on top.
  const gain = bed ? Math.min((item.level ?? -23) - now.mean, -2 - now.peak) : -3 - now.peak;
  ffmpeg([...cut, '-af', `${shape},${fade},volume=${gain.toFixed(2)}dB,alimiter=limit=0.9:level=disabled`, '-ac', bed ? '2' : '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', bed ? '72k' : '64k', '-vbr', 'on', join(out, item.out)]);
  console.log(`${item.out.padEnd(16)} ${bed ? 'bed ' : 'shot'} from ${item.file}  mean ${now.mean} dB, peak ${now.peak} dB, gain ${gain.toFixed(1)} dB, ${(statSync(join(out, item.out)).size / 1024).toFixed(0)} KB`);
}
