import { getVideoBuffer, getWidth, getHeight } from './mgba';

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let imageData: ImageData | null = null;

export function initRenderer(canvasElement: HTMLCanvasElement): void {
  canvas = canvasElement;
  const width = getWidth();
  const height = getHeight();
  canvas.width = width;
  canvas.height = height;
  ctx = canvas.getContext('2d', { alpha: false })!;
  ctx.imageSmoothingEnabled = false;
  imageData = ctx.createImageData(width, height);
}

export function renderFrame(): void {
  if (!ctx || !imageData) return;

  const buffer = getVideoBuffer();
  const data = imageData.data;

  for (let i = 0; i < buffer.length; i += 4) {
    data[i] = buffer[i];
    data[i + 1] = buffer[i + 1];
    data[i + 2] = buffer[i + 2];
    data[i + 3] = 255;
  }

  ctx.putImageData(imageData, 0, 0);
}
