// Turns speech into an MP3 while it is being made (LAME, through lamejs)
import { Mp3Encoder } from './lamejs/dist/lamejs.js';
let enc, out = [], rate;
onmessage = ({ data: a }) => {
  if (a.end) { if (enc) out.push(enc.flush()); postMessage(new Blob(out, { type: 'audio/mpeg' })); return; }
  if (!enc) enc = new Mp3Encoder(1, rate = a.rate, 96);
  const t = new Int16Array(a.audio.length + Math.round(a.gap * rate));
  for (let e = 0; e < a.audio.length; e++) t[e] = Math.max(-1, Math.min(1, a.audio[e])) * 32767;
  for (let e = 0; e < t.length; e += 23040) out.push(enc.encodeBuffer(t.subarray(e, e + 23040)));
};
