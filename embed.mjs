// 把 data/rules.js 裡所有資料轉成向量，存成 data/vectors.bin（int8）。
// 用法：node embed.mjs（需要 @huggingface/transformers@3.0.2）
// 瀏覽器查詢時用同一個模型（Xenova/multilingual-e5-small），問題加 "query: "，資料加 "passage: "。
import fs from 'fs';
import { pipeline } from '@huggingface/transformers';
const src = fs.readFileSync('data/rules.js', 'utf8').replace(/^window\.DATA=/, '').replace(/;\s*$/, '');
const D = JSON.parse(src);
const texts = [
  ...D.rules.map(r => r.zh + ' ' + r.quote),
  ...D.chunks.map(c => c.doc + '\n' + c.t),
  ...D.notes.map(n => n.page + ' ' + n.zh + ' ' + n.quote),
];
const ex = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { dtype: 'q8' });
const dims = 384, out = new Int8Array(texts.length * dims);
const B = 16, t0 = Date.now();
for (let i = 0; i < texts.length; i += B) {
  const batch = texts.slice(i, i + B).map(t => 'passage: ' + t.slice(0, 1500));
  const v = (await ex(batch, { pooling: 'mean', normalize: true })).tolist();
  v.forEach((vec, j) => vec.forEach((x, d) => out[(i + j) * dims + d] = Math.max(-127, Math.min(127, Math.round(x * 127)))));
  if (i % 160 === 0) console.log(`${i}/${texts.length}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
fs.writeFileSync('data/vectors.bin', Buffer.from(out.buffer));
fs.writeFileSync('data/vectors.json', JSON.stringify({ model: 'Xenova/multilingual-e5-small', dims, counts: { rules: D.rules.length, chunks: D.chunks.length, notes: D.notes.length } }));
console.log('done', texts.length, 'vectors', ((Date.now() - t0) / 1000).toFixed(0) + 's');
