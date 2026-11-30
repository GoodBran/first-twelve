import move from '../audio/move.wav?inline';
import capture from '../audio/capture.wav?inline';

const clips = { move, capture };
const decoded = new Map();
let active;

// These two short WAVs are bundled with the app, so the first move needs no download.
function bufferFor(context, name) {
  if (!decoded.has(name)) {
    const base64 = clips[name].split(',')[1];
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    decoded.set(name, context.decodeAudioData(bytes.buffer).catch(() => {
      decoded.delete(name);
      return null;
    }));
  }
  return decoded.get(name);
}

export async function playBoardRecording(stage, name, volume) {
  const { context, master } = stage;
  const buffer = await bufferFor(context, name);
  const level = volume();
  if (!buffer || level <= 0) return;

  // Scrubbing the scoresheet cuts the previous tap with a short fade.
  const now = context.currentTime;
  if (active) {
    active.gain.gain.setValueAtTime(active.gain.gain.value, now);
    active.gain.gain.linearRampToValueAtTime(0, now + 0.003);
    active.source.stop(now + 0.003);
  }
  const source = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.value = level;
  source.buffer = buffer;
  source.connect(gain).connect(master);
  active = { source, gain };
  source.onended = () => {
    if (active?.source === source) active = undefined;
    source.disconnect();
    gain.disconnect();
  };
  source.start(now);
}
