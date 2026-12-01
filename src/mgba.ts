interface MGBAModule {
  _mgba_init(): number;
  _mgba_load_rom(ptr: number, size: number): number;
  _mgba_run_frame(): void;
  _mgba_set_keys(keys: number): void;
  _mgba_get_video_buffer(): number;
  _mgba_get_width(): number;
  _mgba_get_height(): number;
  _mgba_get_audio_samples(outPtr: number, maxSamples: number): number;
  _mgba_get_audio_sample_rate(): number;
  _mgba_get_state_size(): number;
  _mgba_save_state(ptr: number): number;
  _mgba_load_state(ptr: number): number;
  _mgba_alloc(size: number): number;
  _mgba_free(ptr: number): void;
  _mgba_destroy(): void;
  _malloc(size: number): number;
  _free(ptr: number): void;
  HEAPU8: Uint8Array;
  HEAP16: Int16Array;
  HEAPU32: Uint32Array;
}

declare function createMGBA(config?: Record<string, unknown>): Promise<MGBAModule>;

let module: MGBAModule | null = null;

export async function initMGBA(): Promise<MGBAModule> {
  if (module) return module;

  const factory = (window as unknown as { createMGBA: typeof createMGBA }).createMGBA;
  if (!factory) {
    throw new Error('mGBA WASM module not loaded. Ensure mgba.js is included.');
  }

  module = await factory({
    locateFile: (path: string) => `wasm/${path}`,
  });

  const result = module._mgba_init();
  if (result !== 0) {
    throw new Error(`mGBA init failed with code ${result}`);
  }

  return module;
}

export function getModule(): MGBAModule {
  if (!module) throw new Error('mGBA not initialized');
  return module;
}

export function loadROM(romData: Uint8Array): void {
  const m = getModule();
  const ptr = m._malloc(romData.length);
  m.HEAPU8.set(romData, ptr);
  const result = m._mgba_load_rom(ptr, romData.length);
  m._free(ptr);
  if (result !== 0) {
    throw new Error(`ROM load failed with code ${result}`);
  }
}

export function runFrame(): void {
  getModule()._mgba_run_frame();
}

export function setKeys(keys: number): void {
  getModule()._mgba_set_keys(keys);
}

export function getVideoBuffer(): Uint8ClampedArray {
  const m = getModule();
  const ptr = m._mgba_get_video_buffer();
  const width = m._mgba_get_width();
  const height = m._mgba_get_height();
  const size = width * height * 4;
  return new Uint8ClampedArray(m.HEAPU8.buffer, ptr, size);
}

export function getWidth(): number {
  return getModule()._mgba_get_width();
}

export function getHeight(): number {
  return getModule()._mgba_get_height();
}

export function getAudioSamples(maxSamples: number): Int16Array {
  const m = getModule();
  const bufSize = maxSamples * 2 * 2;
  const ptr = m._malloc(bufSize);
  const count = m._mgba_get_audio_samples(ptr, maxSamples);
  const samples = new Int16Array(count * 2);
  samples.set(new Int16Array(m.HEAP16.buffer, ptr, count * 2));
  m._free(ptr);
  return samples;
}

export function getAudioSampleRate(): number {
  return getModule()._mgba_get_audio_sample_rate();
}

export function getStateSize(): number {
  return getModule()._mgba_get_state_size();
}

export function saveState(): Uint8Array | null {
  const m = getModule();
  const size = m._mgba_get_state_size();
  if (size <= 0) return null;
  const ptr = m._malloc(size);
  const ok = m._mgba_save_state(ptr);
  if (!ok) {
    m._free(ptr);
    return null;
  }
  const data = new Uint8Array(size);
  data.set(new Uint8Array(m.HEAPU8.buffer, ptr, size));
  m._free(ptr);
  return data;
}

export function loadState(data: Uint8Array): boolean {
  const m = getModule();
  const ptr = m._malloc(data.length);
  m.HEAPU8.set(data, ptr);
  const ok = m._mgba_load_state(ptr);
  m._free(ptr);
  return ok !== 0;
}

export function destroy(): void {
  if (module) {
    module._mgba_destroy();
    module = null;
  }
}

export enum GBAKey {
  A = 0,
  B = 1,
  SELECT = 2,
  START = 3,
  RIGHT = 4,
  LEFT = 5,
  UP = 6,
  DOWN = 7,
  R = 8,
  L = 9,
}
