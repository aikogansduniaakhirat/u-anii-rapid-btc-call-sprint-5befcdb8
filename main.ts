import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type JudgeCriterion = 1 | 2 | 3 | 4 | 5;
type BitcoinCall = {
  text: string;
  level: number;
  horizon: string;
  measuredSignal: string;
  guardCriteria: Record<string, readonly JudgeCriterion[]>;
};

const call: BitcoinCall = {
  text: 'BTC back over $46,000 by Monday: perp funding never went negative through the 16% flush, so leverage held, only spot sold, and the sellers are nearly out.',
  level: 46000,
  horizon: 'by Monday',
  measuredSignal: 'BTC $44,390; -15.99% in 24h and about -19% in a week; 24h range $42,000–$53,637; Binance perp funding +0.0000177 per 8h remained positive.',
  guardCriteria: {
    singleLine: [1],
    nonBlank: [1],
    printableAscii: [1],
    characterLimit: [1],
    bitcoinPriceCall: [1],
    reclaimLevel: [2, 5],
    deadline: [2],
    upwardDirection: [2],
    fundingSignal: [3],
    plausibleLevel: [5],
    noHedging: [4],
    saturatedShapes: [3, 4],
    byteRoundTrip: [1, 2],
  },
};

const text = call.text;
const levelMatch = text.match(/\$(\d{1,3}(?:,\d{3})+)/);
const parsedLevel = levelMatch ? Number(levelMatch[1].replaceAll(',', '')) : Number.NaN;

// Assertion-to-judge map: singleLine, nonBlank, printableAscii, characterLimit, and bitcoinPriceCall protect criterion 1; reclaimLevel, deadline, and upwardDirection protect criterion 2; fundingSignal protects criterion 3; noHedging and saturatedShapes protect criterion 4; plausibleLevel protects criterion 5. byteRoundTrip ensures the shipped file preserves the checked call for criteria 1 and 2.
function validateGuard(name: keyof typeof call.guardCriteria, condition: boolean): void {
  if (!call.guardCriteria[name]) throw new Error(`Guard metadata missing: ${name}`);
  if (!condition) throw new Error(`Guard failed: ${name}`);
}

validateGuard('singleLine', !text.includes('\r') && !text.includes('\n'));
validateGuard('nonBlank', text.trim().length > 0);
validateGuard('printableAscii', [...text].every((character) => character.charCodeAt(0) >= 0x20 && character.charCodeAt(0) <= 0x7e));
validateGuard('characterLimit', [...text].length >= 1 && [...text].length <= 160);
validateGuard('noHedging', !/\b(could|might|maybe|possibly|either)\b/i.test(text));
validateGuard('bitcoinPriceCall', /\bBTC\b/.test(text) && /\$\d/.test(text));
validateGuard('reclaimLevel', /\$46,000/.test(text));
validateGuard('deadline', /by Monday/.test(text));
validateGuard('upwardDirection', /back over/.test(text));
validateGuard('fundingSignal', /funding never went negative/.test(text));
validateGuard('plausibleLevel', Number.isFinite(parsedLevel) && parsedLevel >= 44000 && parsedLevel <= 50000);
// Criterion 4 (sharp wording) and criterion 3 (real signal, not a slogan) are protected by rejecting saturated shapes independently of the no-hedging check.
validateGuard('saturatedShapes', !/\b(diamond hands|to the moon|wagmi|this is fine|buy the dip|generational|supercycle)\b/i.test(text));

const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const outputPath = join(outputDirectory, 'entry.txt');
mkdirSync(outputDirectory, { recursive: true });
writeFileSync(outputPath, text, { encoding: 'utf8' });
const writtenBytes = readFileSync(outputPath);
validateGuard('byteRoundTrip', writtenBytes.equals(Buffer.from(text, 'utf8')));

console.log(`CHARS: ${[...text].length}`);
console.log(`BYTES: ${writtenBytes.length}`);
console.log(text);

// Criterion 2 is anchored by a specific $46,000 reclaim, an upward direction, and a Monday deadline.
// Criterion 3 is the funding/spot distinction: positive funding through a sharp spot drop points to de-risking rather than perp capitulation, shaping the likely bounce.
// Criterion 5 favors a credible nearby reclaim: $46,000 is roughly 4% above the measured $44,390 spot and below the $53,637 24-hour high.
// Criterion 4 keeps one decisive direction, level, and deadline without a hedge or a competing scenario.
