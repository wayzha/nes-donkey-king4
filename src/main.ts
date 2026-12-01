import { initMGBA, loadROM, runFrame } from './mgba';
import { initRenderer, renderFrame } from './renderer';
import { initAudio, pushAudioSamples, resumeAudio, isAudioStarted } from './audio';
import { initInput, pollGamepad } from './input';
import { saveToSlot, loadFromSlot, hasSlotData, getSlotCount } from './savestate';

let running = false;
let romLoaded = false;

const statusEl = document.getElementById('status')!;
const canvasEl = document.getElementById('screen') as HTMLCanvasElement;
const startOverlay = document.getElementById('start-overlay')!;
const slotContainer = document.getElementById('save-slots')!;

function setStatus(msg: string): void {
  statusEl.textContent = msg;
}

function updateSlotButtons(): void {
  slotContainer.innerHTML = '';
  for (let i = 0; i < getSlotCount(); i++) {
    const hasData = hasSlotData(i);
    const saveBtn = document.createElement('button');
    saveBtn.className = 'slot-btn save-btn';
    saveBtn.textContent = `Save ${i + 1}`;
    saveBtn.disabled = !romLoaded;
    saveBtn.onclick = () => {
      if (saveToSlot(i)) {
        setStatus(`Saved to slot ${i + 1}`);
        updateSlotButtons();
      }
    };

    const loadBtn = document.createElement('button');
    loadBtn.className = 'slot-btn load-btn';
    loadBtn.textContent = `Load ${i + 1}`;
    loadBtn.disabled = !hasData || !romLoaded;
    loadBtn.onclick = () => {
      if (loadFromSlot(i)) {
        setStatus(`Loaded from slot ${i + 1}`);
      }
    };

    const group = document.createElement('div');
    group.className = 'slot-group';
    group.appendChild(saveBtn);
    group.appendChild(loadBtn);
    slotContainer.appendChild(group);
  }
}

function gameLoop(): void {
  if (!running) return;

  pollGamepad();
  runFrame();
  renderFrame();
  pushAudioSamples();

  requestAnimationFrame(gameLoop);
}

async function startEmulator(): Promise<void> {
  setStatus('Loading mGBA WASM...');

  try {
    await initMGBA();
    setStatus('Loading ROM...');

    const response = await fetch('donkey-kong.gba');
    if (!response.ok) throw new Error(`ROM fetch failed: ${response.status}`);
    const romBuffer = new Uint8Array(await response.arrayBuffer());

    loadROM(romBuffer);
    romLoaded = true;
    setStatus('Initializing...');

    initRenderer(canvasEl);
    initInput();
    await initAudio();

    updateSlotButtons();
    setStatus('Running');
    running = true;
    gameLoop();
  } catch (err) {
    setStatus(`Error: ${err instanceof Error ? err.message : String(err)}`);
    console.error(err);
  }
}

async function handleUserStart(): Promise<void> {
  startOverlay.style.display = 'none';
  if (!isAudioStarted()) {
    await resumeAudio();
  }
  if (!running && !romLoaded) {
    await startEmulator();
  } else if (!running && romLoaded) {
    running = true;
    await resumeAudio();
    gameLoop();
  }
}

startOverlay.addEventListener('click', handleUserStart);
document.addEventListener('keydown', async (e) => {
  if (!romLoaded && (e.code === 'Enter' || e.code === 'Space')) {
    await handleUserStart();
  }

  if (romLoaded) {
    if (!isAudioStarted()) await resumeAudio();

    if (e.code === 'F5') {
      e.preventDefault();
      if (saveToSlot(0)) {
        setStatus('Quick save to slot 1');
        updateSlotButtons();
      }
    }
    if (e.code === 'F8') {
      e.preventDefault();
      if (loadFromSlot(0)) {
        setStatus('Quick load from slot 1');
      }
    }
  }
});
