// 카드 → MP4. 브라우저의 VideoEncoder로 H.264를 만들고 mp4-muxer로 묶음.
// cardnews-mini의 encode.js(tiaz0128, MIT)를 옮긴 것: 시계가 아니라 장 번호로 그려서 느린 컴퓨터에서도 같은 영상이 나옴.
(() => {
const CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42001f'];
const can = () => typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
async function mp4({ width, height, fps, frames, draw, onProgress }) {
  if (!can()) throw new Error('이 브라우저에서는 영상을 만들 수 없어요. Chrome에서 열어 주세요.');
  const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width, height, frameRate: fps }, fastStart: 'in-memory' });
  let failure = null;
  const encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => (failure = e) });
  const base = { width, height, framerate: fps, bitrate: Math.round(width * height * fps * .22), latencyMode: 'quality' };
  let codec = null;
  for (const c of CODECS) if ((await VideoEncoder.isConfigSupported({ codec: c, ...base })).supported) { codec = c; break; }
  if (!codec) throw new Error('이 브라우저에서는 영상을 만들 수 없어요. Chrome에서 열어 주세요.');
  encoder.configure({ codec, ...base });
  for (let i = 0; i < frames && !failure; i++) {
    while (encoder.encodeQueueSize > 4) await new Promise(r => setTimeout(r, 1));
    const frame = new VideoFrame(draw(i), { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
    encoder.encode(frame, { keyFrame: i % fps === 0 }); frame.close(); onProgress?.((i + 1) / frames);
  }
  if (!failure) await encoder.flush();
  encoder.close(); if (failure) throw failure;
  muxer.finalize(); return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}
// 여러 영상을 한 파일로(압축 없이 묶기만)
const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
async function zip(files) {
  const parts = [], dir = []; let at = 0;
  for (const { name, blob } of files) {
    const data = new Uint8Array(await blob.arrayBuffer()), n = new TextEncoder().encode(name), sum = crc(data);
    const head = (sig, len, cen) => { const v = new DataView(new ArrayBuffer(len)); v.setUint32(0, sig, true); let o = 4; if (cen) { v.setUint16(o, 20, true); o += 2; }
      v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 0x5d97, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, n.length, true);
      if (cen) v.setUint32(42, at, true); return new Uint8Array(v.buffer); };
    parts.push(head(0x04034b50, 30), n, data); dir.push(head(0x02014b50, 46, true), n); at += 30 + n.length + data.length;
  }
  const size = dir.reduce((s, b) => s + b.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, size, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...dir, end.buffer], { type: 'application/zip' });
}
window.Encode = { can, mp4, zip };
})();
