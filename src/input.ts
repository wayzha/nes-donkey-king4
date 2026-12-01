import { GBAKey, setKeys } from './mgba';

const keyMap: Record<string, GBAKey> = {
  'KeyZ': GBAKey.A,
  'KeyX': GBAKey.B,
  'ShiftLeft': GBAKey.SELECT,
  'ShiftRight': GBAKey.SELECT,
  'Enter': GBAKey.START,
  'ArrowRight': GBAKey.RIGHT,
  'ArrowLeft': GBAKey.LEFT,
  'ArrowUp': GBAKey.UP,
  'ArrowDown': GBAKey.DOWN,
  'KeyS': GBAKey.R,
  'KeyA': GBAKey.L,
};

let keyState = 0;
let gamepadConnected = false;

function updateKeyState(): void {
  setKeys(keyState);
}

function onKeyDown(e: KeyboardEvent): void {
  const key = keyMap[e.code];
  if (key !== undefined) {
    e.preventDefault();
    keyState |= (1 << key);
    updateKeyState();
  }
}

function onKeyUp(e: KeyboardEvent): void {
  const key = keyMap[e.code];
  if (key !== undefined) {
    e.preventDefault();
    keyState &= ~(1 << key);
    updateKeyState();
  }
}

const GAMEPAD_DEADZONE = 0.3;

export function pollGamepad(): void {
  const gamepads = navigator.getGamepads();
  if (!gamepads) return;

  for (const gp of gamepads) {
    if (!gp) continue;

    let gpKeys = 0;

    if (gp.buttons[0]?.pressed) gpKeys |= (1 << GBAKey.A);
    if (gp.buttons[1]?.pressed) gpKeys |= (1 << GBAKey.B);
    if (gp.buttons[2]?.pressed) gpKeys |= (1 << GBAKey.B);
    if (gp.buttons[3]?.pressed) gpKeys |= (1 << GBAKey.A);
    if (gp.buttons[4]?.pressed) gpKeys |= (1 << GBAKey.L);
    if (gp.buttons[5]?.pressed) gpKeys |= (1 << GBAKey.R);
    if (gp.buttons[8]?.pressed) gpKeys |= (1 << GBAKey.SELECT);
    if (gp.buttons[9]?.pressed) gpKeys |= (1 << GBAKey.START);

    if (gp.buttons[12]?.pressed) gpKeys |= (1 << GBAKey.UP);
    if (gp.buttons[13]?.pressed) gpKeys |= (1 << GBAKey.DOWN);
    if (gp.buttons[14]?.pressed) gpKeys |= (1 << GBAKey.LEFT);
    if (gp.buttons[15]?.pressed) gpKeys |= (1 << GBAKey.RIGHT);

    const axisX = gp.axes[0] ?? 0;
    const axisY = gp.axes[1] ?? 0;
    if (axisX < -GAMEPAD_DEADZONE) gpKeys |= (1 << GBAKey.LEFT);
    if (axisX > GAMEPAD_DEADZONE) gpKeys |= (1 << GBAKey.RIGHT);
    if (axisY < -GAMEPAD_DEADZONE) gpKeys |= (1 << GBAKey.UP);
    if (axisY > GAMEPAD_DEADZONE) gpKeys |= (1 << GBAKey.DOWN);

    setKeys(keyState | gpKeys);
    return;
  }
}

export function initInput(): void {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  window.addEventListener('gamepadconnected', () => {
    gamepadConnected = true;
  });
  window.addEventListener('gamepaddisconnected', () => {
    gamepadConnected = false;
  });
}

export function isGamepadConnected(): boolean {
  return gamepadConnected;
}

export function destroyInput(): void {
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  keyState = 0;
}
