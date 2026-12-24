"use client";

import dynamic from 'next/dynamic';
import { useState, useEffect, useRef } from 'react';
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";

// The fallback scene for Safari or browsers without OffscreenCanvas
const Scene = dynamic(() => import('@/components/Three/Scene'), {
  ssr: false,
});

// Renders the scene in a worker. The canvas and worker are created together and
// destroyed together, because a canvas can only be handed to a worker once.
function OffscreenScene({ isDark, isHome }: { isDark: boolean; isHome: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:relative;width:100%;height:100%;overflow:hidden;display:block';
    container.appendChild(canvas);

    const worker = new Worker(new URL('../../workers/scene-worker.tsx', import.meta.url), { type: 'module' });
    worker.onerror = (err) => console.error('[Main] Worker onerror fired:', err.message);
    worker.onmessageerror = (err) => console.error('[Main] Worker onmessageerror fired:', err);
    workerRef.current = worker;

    const size = () => ({
      width: canvas.clientWidth,
      height: canvas.clientHeight,
      top: canvas.offsetTop,
      left: canvas.offsetLeft,
    });

    const offscreen = canvas.transferControlToOffscreen();
    worker.postMessage(
      {
        type: 'init',
        payload: {
          props: {
            camera: { position: [0, 0, 5], fov: 45 },
            dpr: [1, 1.5],
            gl: { localClippingEnabled: true },
          },
          drawingSurface: offscreen,
          ...size(),
          // The worker reuses this on every resize, so apply the 1.5 cap here too
          pixelRatio: Math.min(window.devicePixelRatio, 1.5),
        },
      },
      [offscreen]
    );

    // Track scroll and send to worker (batched by rAF)
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
        worker.postMessage({ type: 'scene-state', scrollProgress: progress });
      });
    };
    const onResize = () => worker.postMessage({ type: 'resize', payload: size() });

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    // One late resize fixes a 0x0 canvas if layout hadn't settled during init
    const timer = setTimeout(onResize, 500);

    return () => {
      clearTimeout(timer);
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      worker.terminate();
      workerRef.current = null;
      canvas.remove();
    };
  }, []);

  // Send theme and route to the worker when they change
  useEffect(() => {
    workerRef.current?.postMessage({ type: 'scene-state', isDark, isHome });
  }, [isDark, isHome]);

  return <div ref={containerRef} className="w-full h-full" />;
}

export default function SceneWrapper() {
  const [shouldLoad, setShouldLoad] = useState(false);
  
  // DOM-dependent state
  const { theme, resolvedTheme } = useTheme();
  const isDark = theme === "dark" || resolvedTheme === "dark";
  const pathname = usePathname();
  const isHome = pathname === "/";
  
  useEffect(() => {
    // Defer 3D loading until the browser is idle, with a small initial buffer.
    const timer = setTimeout(() => {
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => setShouldLoad(true), { timeout: 3000 });
      } else {
        setShouldLoad(true);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, []);

  if (!shouldLoad) return null;

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none transition-opacity duration-1000 ease-in-out opacity-100" aria-hidden="true">
      {'transferControlToOffscreen' in HTMLCanvasElement.prototype ? (
        <OffscreenScene isDark={isDark} isHome={isHome} />
      ) : (
        <Scene />
      )}
    </div>
  );
}
