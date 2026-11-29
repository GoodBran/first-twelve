const files = import.meta.glob('../audio/*.mp3', { eager: true, import: 'default', query: '?url&no-inline' });
const decoded = new Map();

// The live synth provides an immediate substitute on slow connections or a failed decode.
export const chessFallbacks = {
  move: 'move', minor: 'move', heavy: 'move', capture: 'capture', castle: 'capture',
  check: 'notification', checkmate: 'done', promotion: 'bloom', success: 'success', retry: 'close',
};

export function playRecording(context, name, play) {
  const url = files[`../audio/${name}.mp3`];
  if (!url) return play(null);

  let recording = decoded.get(url);
  if (recording && !(recording instanceof Promise)) return play(recording);
  if (!recording) {
    recording = fetch(url).then(response => {
      if (!response.ok) throw new Error(`Sound download failed (${response.status})`);
      return response.arrayBuffer();
    }).then(data => context.decodeAudioData(data)).then(buffer => {
      decoded.set(url, buffer);
      return buffer;
    }).catch(() => {
      decoded.delete(url);
      return null;
    });
    decoded.set(url, recording);
  }

  // Only the first load can time out. A late download still warms the cache for the next move.
  let delivered = false;
  const timer = setTimeout(() => {
    delivered = true;
    play(null);
  }, 90);
  recording.then(buffer => {
    clearTimeout(timer);
    if (!delivered) play(buffer);
  });
}
