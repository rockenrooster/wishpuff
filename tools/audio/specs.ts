/** Spectrograms of chosen recipes (variant 0) into captures/spec_<id>.png: node tools/audio/specs.ts id1 id2 ... */
import { spectrogramPng } from './synth.ts';
import { EXTRA } from './extra.ts';
import { SFX } from './sfx.ts';
import { VOICES } from './voices.ts';

for (const id of process.argv.slice(2)) {
  const rec = [...SFX, ...VOICES, ...EXTRA].find((r) => r.id === id);
  if (!rec) { console.log('no recipe', id); continue; }
  spectrogramPng(`captures/spec_${id.replace(/\./g, '_')}.png`, rec.render(0), 10000);
  console.log('captures/spec_' + id.replace(/\./g, '_') + '.png');
}
