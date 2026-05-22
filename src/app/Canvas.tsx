import { useRef, useEffect, useCallback } from 'react';
import { WebGLContext } from '../gpu/WebGLContext';
import { Simulation } from '../simulation/Simulation';
import { params } from '../simulation/params';
import Panel from '../ui/Panel';
import FpsCounter from '../ui/FpsCounter';

export default function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<WebGLContext | null>(null);
  const simRef = useRef<Simulation | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!ctxRef.current) {
      ctxRef.current = new WebGLContext(canvas);
    }

    const resize = () => {
      canvas.width = window.innerWidth * 1.5;
      canvas.height = window.innerHeight * 1.5;
      simRef.current?.resize(canvas.width, canvas.height);
    };

    resize();

    if (!simRef.current) {
      simRef.current = new Simulation(ctxRef.current, canvas.width, canvas.height);
    }
    simRef.current.start();

    const updateBrushPos = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      params.brushX = (e.clientX - rect.left) / rect.width;
      params.brushY = 1.0 - (e.clientY - rect.top) / rect.height;
    };
    const onPointerDown = (e: PointerEvent) => {
      updateBrushPos(e);
      params.brushActive = true;
    };
    const onPointerMove = (e: PointerEvent) => {
      updateBrushPos(e);
    };
    const onPointerUp = () => {
      params.brushActive = false;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', resize);

    return () => {
      simRef.current?.stop();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleReset = useCallback(() => {
    simRef.current?.reset();
  }, []);

  const handleClearSubstrate = useCallback(() => {
    simRef.current?.clearSubstrate();
  }, []);

  const handleSetMaskImage = useCallback(async (file: File) => {
    await simRef.current?.setMaskImage(file);
  }, []);

  const handleApplyMask = useCallback(() => {
    simRef.current?.applyMask();
  }, []);

  const handleClearMask = useCallback(() => {
    simRef.current?.clearMask();
  }, []);

  const handleCaptureFrame = useCallback(async (scale: number, format: 'png' | 'jpeg') => {
    const sim = simRef.current;
    if (!sim) throw new Error('Simulation not initialised');
    return sim.captureFrame(scale, format);
  }, []);

  const handleSetRenderHook = useCallback((cb: (() => void) | null) => {
    if (simRef.current) simRef.current.onFrameStart = cb;
  }, []);

  const getFps = useCallback(() => simRef.current?.getFps() ?? 0, []);

  return (
    <>
      <canvas ref={canvasRef} />
      <Panel
        onReset={handleReset}
        onClearSubstrate={handleClearSubstrate}
        onSetMaskImage={handleSetMaskImage}
        onApplyMask={handleApplyMask}
        onClearMask={handleClearMask}
        canvasRef={canvasRef}
        onCaptureFrame={handleCaptureFrame}
        onSetRenderHook={handleSetRenderHook}
      />
      <FpsCounter getFps={getFps} />
    </>
  );
}
