import move1 from '../audio/move-1.wav?inline';
import move2 from '../audio/move-2.wav?inline';
import move3 from '../audio/move-3.wav?inline';
import capture from '../audio/capture.wav?inline';

// Real pieces on a wooden board (see scripts/generate-sounds.py). A move rotates through three takes
// so a run of moves sounds like hands on a board, not one sample repeating.
const clips = { move: [move1, move2, move3], capture: [capture] };
const decoded = new Map();
const lastTake = {};
let active;

function takeOf(name) {
  const takes = clips[name];
  let take = Math.floor(Math.random() * takes.length);
  if (takes.length > 1 && take === lastTake[name]) take = (take + 1) % takes.length;
  lastTake[name] = take;
  return takes[take];
}

// These short WAVs are bundled with the app, so the first move needs no download.
function bufferFor(context, clip) {
  if (!decoded.has(clip)) {
    const base64 = clip.split(',')[1];
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
    decoded.set(clip, context.decodeAudioData(bytes.buffer).catch(() => {
      decoded.delete(clip);
      return null;
    }));
  }
  return decoded.get(clip);
}

export async function playBoardRecording(stage, name, volume) {
  const { context, master } = stage;
  const buffer = await bufferFor(context, takeOf(name));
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
