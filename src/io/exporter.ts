
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

export type FrameFormat = 'png' | 'jpeg';

function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function saveFrameBlob(blob: Blob, format: FrameFormat): void {
  const ext = format === 'png' ? 'png' : 'jpg';
  downloadBlob(blob, `physarum-${timestamp()}.${ext}`);
}

const CAPTURE_FPS = 30;

const FRAME_DURATION_US = Math.round(1_000_000 / CAPTURE_FPS);

const KEYFRAME_INTERVAL_FRAMES = CAPTURE_FPS;

export interface VideoRecorderOptions {
  bitsPerSecond?: number;
  setRenderHook: (cb: (() => void) | null) => void;
  onStop?: (sizeBytes: number) => void;
  onError?: (err: Error) => void;
}

function evenDim(n: number): number {
  return n - (n % 2);
}

export class VideoRecorder {
  private encoder: VideoEncoder | null = null;
  private muxer: Muxer<ArrayBufferTarget> | null = null;
  private startedAt = 0;
  private frameCount = 0;
  private clearHook: (() => void) | null = null;

  start(canvas: HTMLCanvasElement, opts: VideoRecorderOptions): void {
    if (this.encoder) throw new Error('Recorder already running');
    if (typeof VideoEncoder === 'undefined') {
      throw new Error('WebCodecs not supported in this browser');
    }

    const width = evenDim(canvas.width);
    const height = evenDim(canvas.height);
    if (width < 2 || height < 2) {
      throw new Error(`Canvas too small to encode (${canvas.width}×${canvas.height})`);
    }

    const codec = 'avc1.640032';

    this.muxer = new Muxer({
      target: new ArrayBufferTarget(),
      video: {
        codec: 'avc',
        width,
        height,
        frameRate: CAPTURE_FPS,
      },

      fastStart: 'in-memory',
    });

    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        this.muxer?.addVideoChunk(chunk, meta);
      },
      error: (err) => {
        opts.onError?.(err);
        this.cleanup();
      },
    });

    encoder.configure({
      codec,
      width,
      height,

      bitrate: opts.bitsPerSecond ?? 12_000_000,
      framerate: CAPTURE_FPS,

      latencyMode: 'realtime',

      hardwareAcceleration: 'prefer-hardware',
    });

    this.encoder = encoder;
    this.frameCount = 0;
    this.startedAt = performance.now();

    const minIntervalMs = 1000 / CAPTURE_FPS;
    let lastCapture = performance.now();
    opts.setRenderHook(() => {
      if (!this.encoder) return;
      const now = performance.now();
      if (now - lastCapture < minIntervalMs) return;
      lastCapture = now;

      try {
        const frame = new VideoFrame(canvas, {
          timestamp: this.frameCount * FRAME_DURATION_US,
          duration: FRAME_DURATION_US,
        });
        const keyFrame = this.frameCount % KEYFRAME_INTERVAL_FRAMES === 0;
        this.encoder.encode(frame, { keyFrame });
        frame.close();
        this.frameCount++;
      } catch (err) {
        opts.onError?.(err instanceof Error ? err : new Error(String(err)));
        this.cleanup();
      }
    });
    this.clearHook = () => opts.setRenderHook(null);

    try {
      const seedFrame = new VideoFrame(canvas, {
        timestamp: 0,
        duration: FRAME_DURATION_US,
      });
      encoder.encode(seedFrame, { keyFrame: true });
      seedFrame.close();
      this.frameCount = 1;
    } catch (err) {
      opts.onError?.(err instanceof Error ? err : new Error(String(err)));
      this.cleanup();
      return;
    }

    this.onStopCallback = opts.onStop ?? null;
  }

  private onStopCallback: ((sizeBytes: number) => void) | null = null;

  private stopping = false;

  async stop(): Promise<void> {
    if (this.stopping || !this.encoder || !this.muxer) return;
    this.stopping = true;

    const encoder = this.encoder;
    const muxer = this.muxer;
    const onStop = this.onStopCallback;

    this.clearHook?.();
    this.clearHook = null;

    try {
      await encoder.flush();
      muxer.finalize();
      const { buffer } = muxer.target;
      const blob = new Blob([buffer], { type: 'video/mp4' });
      downloadBlob(blob, `physarum-${timestamp()}.mp4`);
      onStop?.(blob.size);
    } finally {
      encoder.close();
      this.cleanup();
      this.stopping = false;
    }
  }

  private cleanup(): void {
    this.encoder = null;
    this.muxer = null;
    this.onStopCallback = null;
    this.clearHook?.();
    this.clearHook = null;
  }

  get isRecording(): boolean {
    return this.encoder !== null;
  }

  get elapsedMs(): number {
    return this.encoder ? performance.now() - this.startedAt : 0;
  }

  static async isSupported(): Promise<boolean> {
    if (typeof VideoEncoder === 'undefined') return false;
    try {
      const { supported } = await VideoEncoder.isConfigSupported({
        codec: 'avc1.640028',
        width: 1280,
        height: 720,
        bitrate: 8_000_000,
        framerate: 30,
      });
      return !!supported;
    } catch {
      return false;
    }
  }
}
