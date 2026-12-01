import { getAudioSamples, getAudioSampleRate } from './mgba';

const BUFFER_SIZE = 4096;
const MAX_QUEUED_SAMPLES = 48000;

let audioCtx: AudioContext | null = null;
let workletNode: AudioWorkletNode | null = null;
let started = false;

export async function initAudio(): Promise<void> {
  audioCtx = new AudioContext({ sampleRate: getAudioSampleRate() });

  const workletCode = `
class MGBAAudioProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buffer = new Float32Array(${MAX_QUEUED_SAMPLES} * 2);
    this._writePos = 0;
    this._readPos = 0;
    this._count = 0;
    this.port.onmessage = (e) => {
      const samples = e.data;
      const len = samples.length;
      for (let i = 0; i < len; i++) {
        this._buffer[(this._writePos + i) % (${MAX_QUEUED_SAMPLES} * 2)] = samples[i];
      }
      this._writePos = (this._writePos + len) % (${MAX_QUEUED_SAMPLES} * 2);
      this._count = Math.min(this._count + len / 2, ${MAX_QUEUED_SAMPLES});
    };
  }

  process(inputs, outputs) {
    const output = outputs[0];
    const left = output[0];
    const right = output[1];
    const frames = left.length;

    for (let i = 0; i < frames; i++) {
      if (this._count > 0) {
        left[i] = this._buffer[this._readPos];
        right[i] = this._buffer[this._readPos + 1];
        this._readPos = (this._readPos + 2) % (${MAX_QUEUED_SAMPLES} * 2);
        this._count--;
      } else {
        left[i] = 0;
        right[i] = 0;
      }
    }

    return true;
  }
}

registerProcessor('mgba-audio-processor', MGBAAudioProcessor);
`;

  const blob = new Blob([workletCode], { type: 'application/javascript' });
  const url = URL.createObjectURL(blob);

  await audioCtx.audioWorklet.addModule(url);
  URL.revokeObjectURL(url);

  workletNode = new AudioWorkletNode(audioCtx, 'mgba-audio-processor', {
    numberOfInputs: 0,
    numberOfOutputs: 1,
    outputChannelCount: [2],
  });

  workletNode.connect(audioCtx.destination);
}

export function pushAudioSamples(): void {
  if (!workletNode || !audioCtx || audioCtx.state !== 'running') return;

  const samples = getAudioSamples(BUFFER_SIZE);
  if (samples.length === 0) return;

  const floatSamples = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    floatSamples[i] = samples[i] / 32768;
  }

  workletNode.port.postMessage(floatSamples);
}

export async function resumeAudio(): Promise<void> {
  if (audioCtx && audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }
  started = true;
}

export function isAudioStarted(): boolean {
  return started;
}

export function destroyAudio(): void {
  if (workletNode) {
    workletNode.disconnect();
    workletNode = null;
  }
  if (audioCtx) {
    audioCtx.close();
    audioCtx = null;
  }
  started = false;
}
