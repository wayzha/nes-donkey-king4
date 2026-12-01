import { saveState, loadState } from './mgba';

const SAVE_KEY = 'donkey-kong-gba-savestate';
const SLOT_COUNT = 4;

function slotKey(slot: number): string {
  return `${SAVE_KEY}-${slot}`;
}

export function saveToSlot(slot: number): boolean {
  const data = saveState();
  if (!data) return false;

  const encoded = btoa(String.fromCharCode(...data));
  try {
    localStorage.setItem(slotKey(slot), encoded);
    return true;
  } catch {
    return false;
  }
}

export function loadFromSlot(slot: number): boolean {
  const encoded = localStorage.getItem(slotKey(slot));
  if (!encoded) return false;

  const binary = atob(encoded);
  const data = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    data[i] = binary.charCodeAt(i);
  }

  return loadState(data);
}

export function hasSlotData(slot: number): boolean {
  return localStorage.getItem(slotKey(slot)) !== null;
}

export function deleteSlot(slot: number): void {
  localStorage.removeItem(slotKey(slot));
}

export function getSlotCount(): number {
  return SLOT_COUNT;
}
