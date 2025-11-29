import { useRef } from "react";
import { PerformanceMonitor, type PerformanceMetrics } from "./logger";

export function usePerformanceMonitor() {
  const monitorRef = useRef<PerformanceMonitor | null>(null);
  const metricsRef = useRef<PerformanceMetrics | null>(null);

  // Called once AFTER GL is known
  const init = (gl: WebGL2RenderingContext) => {
    if (!monitorRef.current) {
      monitorRef.current = new PerformanceMonitor();
      monitorRef.current.init(gl);
    }
  };

  const beginFrame = () => {
    monitorRef.current?.beginFrame();
  };

  const getMetrics = () => {
    if (!monitorRef.current) return null;
    metricsRef.current = monitorRef.current.getMetrics();
    return metricsRef.current;
  };

  return { init, beginFrame, getMetrics };
}
