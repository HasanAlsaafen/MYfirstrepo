import { au } from '../base/dom.js';
import { byId, get } from '../base/store.js';

/* The couplet's own sound, taken out of the file as it is (nothing is decoded or lost). It plays from its first moment to its last, so nothing depends on how well the phone seeks, and the end is a true end even with the screen locked. */
export const CUTS = new Map();

export const ckey = (id, c) => id + '|' + c.a.toFixed(2) + '|' + c.b.toFixed(2);

export async function cutSound(id, c) {
  const k = ckey(id, c);
  if (CUTS.has(k)) {
    const v = CUTS.get(k);
    CUTS.delete(k);
    CUTS.set(k, v);
    return v;
  }
  const a = await get('audio', id),
    t = byId(id);
  if (!a || !t) throw 0;
  const M = await import('./vendor/mediabunny.min.mjs'),
    input = new M.Input({ source: new M.BlobSource(new Blob([a.buf], { type: t.type })), formats: M.ALL_FORMATS }),
    tr = await input.getPrimaryAudioTrack();
  if (!tr) throw 0;
  const codec = await tr.getCodec(),
    conf = await tr.getDecoderConfig(),
    sink = new M.EncodedPacketSink(tr),
    first = (await sink.getPacket(c.a)) || (await sink.getFirstPacket());
  if (!codec || !first) throw 0;
  const [F, mime] =
    codec === 'mp3'
      ? [M.Mp3OutputFormat, 'audio/mpeg']
      : codec === 'flac'
        ? [M.FlacOutputFormat, 'audio/flac']
        : codec.startsWith('pcm') || /law$/.test(codec)
          ? [M.WavOutputFormat, 'audio/wav']
          : [M.Mp4OutputFormat, 'audio/mp4'];
  const out = new M.Output({ format: new F(), target: new M.BufferTarget() }),
    src = new M.EncodedAudioPacketSource(codec);
  out.addAudioTrack(src);
  await out.start();
  let n = 0;
  for await (const p of sink.packets(first)) {
    if (p.timestamp >= c.b) break;
    await src.add(
      p.clone({ timestamp: Math.max(0, p.timestamp - first.timestamp) }),
      n++ ? undefined : { decoderConfig: conf },
    );
  }
  await out.finalize();
  const v = { url: URL.createObjectURL(new Blob([out.target.buffer], { type: mime })), off: first.timestamp };
  CUTS.set(k, v);
  for (const [q, z] of CUTS) {
    if (CUTS.size <= 6) break;
    if (z.url !== au.src) {
      CUTS.delete(q);
      URL.revokeObjectURL(z.url);
    }
  }
  return v;
}

/* a cut that would not play is made again */
export const dropCut = (id, c) => {
  const v = CUTS.get(ckey(id, c));
  if (v) {
    CUTS.delete(ckey(id, c));
    URL.revokeObjectURL(v.url);
  }
};
