import { useEffect, useRef, useState } from "react";
import { CameraHelper } from "./utils/camera-helper";
import { usePerformanceMonitor } from "./use-performance-metrics";

export function CameraCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const perfRef = useRef<HTMLDivElement>(null);

  const perf = usePerformanceMonitor(); // ❗ No arguments here

  const [helper, setHelper] = useState<CameraHelper | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl2");
    if (!gl) {
      console.error("WebGL2 not supported");
      return;
    }

    // Initialize performance monitor
    perf.init(gl);

    // Create Camera Helper
    const cam = new CameraHelper(gl, {
      cameraConstraints: {
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 60 },
        },
      },
    });

    cam.initialize().then(() => {
      const videoEl = cam.getCameraFeed().getVideoElement();
      Object.assign(videoEl.style, {
        width: "100%",
        height: "100%",
        objectFit: "cover",
      });

      if (videoContainerRef.current) {
        videoContainerRef.current.appendChild(videoEl);
      }

      setHelper(cam);
    });

    let frameId: number;

    const loop = () => {
      perf.beginFrame();

      if (helper) helper.render();

      const stats = perf.getMetrics();
      if (stats && perfRef.current) {
        perfRef.current.innerText =
          `FPS: ${stats.fps.toFixed(1)}\n` +
          `Frame: ${stats.frameTime.toFixed(2)}ms\n` +
          `Avg: ${stats.averageFps.toFixed(1)}\n` +
          `Min/Max: ${stats.minFps.toFixed(1)} / ${stats.maxFps.toFixed(1)}\n` +
          (stats.memoryUsage
            ? `Mem: ${stats.memoryUsage.used.toFixed(1)}MB`
            : "");
      }

      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frameId);
      helper?.destroy();
    };
  }, [helper]); // ❗ re-run only when helper changes

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      <div ref={videoContainerRef} style={styles.video} />
      <canvas ref={canvasRef} style={styles.canvas} />
      <div ref={perfRef} style={styles.hud} />
    </div>
  );
}

const styles = {
  video: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  canvas: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
    pointerEvents: "none" as const,
  },
  hud: {
    position: "absolute" as const,
    left: 10,
    bottom: 10,
    padding: "8px 12px",
    fontFamily: "monospace",
    background: "rgba(0,0,0,0.6)",
    color: "lime",
    whiteSpace: "pre-line" as const,
    zIndex: 99,
    borderRadius: 8,
  },
};
