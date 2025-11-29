export interface PerformanceMetrics {
  fps: number;
  frameTime: number;
  deltaTime: number;
  totalTime: number;
  frameCount: number;
  averageFps: number;
  minFps: number;
  maxFps: number;
  matches: number;
  memoryUsage?: {
    used: number;
    total: number;
    available: number;
  };
  glInfo?: {
    vendor: string;
    renderer: string;
    version: string;
    maxTextureSize: number;
    maxViewportDims: [number, number];
  };
}

export interface PerformanceMonitorOptions {
  updateInterval?: number;
  historySize?: number;
  targetFPS?: number;
}

export class PerformanceMonitor {
  private updateInterval: number;
  private historySize: number;
  private targetFPS: number;

  private frameTimes: number[] = [];
  private frameCount = 0;
  private matches = 0;

  private startTime = 0;
  private lastFrameTime = 0;
  private lastUpdateTime = 0;

  private gl: WebGL2RenderingContext | null = null;

  constructor(options: PerformanceMonitorOptions = {}) {
    this.updateInterval = options.updateInterval ?? 500;
    this.historySize = options.historySize ?? 60;
    this.targetFPS = options.targetFPS ?? 30;
  }

  init(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.startTime = performance.now();
    this.lastFrameTime = this.startTime;
    this.lastUpdateTime = this.startTime;
  }

  beginFrame() {
    const now = performance.now();
    const dt = now - this.lastFrameTime;

    this.frameTimes.push(dt);
    if (this.frameTimes.length > this.historySize) this.frameTimes.shift();

    this.frameCount++;
    this.lastFrameTime = now;
  }

  setMatches(n: number) {
    this.matches = n;
  }

  getMetrics(): PerformanceMetrics {
    const now = performance.now();
    const totalTime = now - this.startTime;

    const recent = this.frameTimes.slice(-30);
    const avgFrameTime =
      recent.reduce((s, x) => s + x, 0) / Math.max(recent.length, 1);

    const fps = avgFrameTime > 0 ? 1000 / avgFrameTime : 0;
    const lastFrame = this.frameTimes.at(-1) ?? 0;

    const fpsList = this.frameTimes.map((t) => (t > 0 ? 1000 / t : 0));

    const metrics: PerformanceMetrics = {
      fps,
      frameTime: lastFrame,
      deltaTime: lastFrame,
      totalTime,
      frameCount: this.frameCount,
      averageFps:
        fpsList.reduce((s, x) => s + x, 0) / Math.max(fpsList.length, 1),
      minFps: Math.min(...fpsList),
      maxFps: Math.max(...fpsList),
      matches: this.matches,
    };

    if ("memory" in performance) {
      const m = (performance as any).memory;
      metrics.memoryUsage = {
        used: m.usedJSHeapSize / 1e6,
        total: m.totalJSHeapSize / 1e6,
        available: m.jsHeapSizeLimit / 1e6,
      };
    }

    if (this.gl) {
      metrics.glInfo = {
        vendor: this.gl.getParameter(this.gl.VENDOR),
        renderer: this.gl.getParameter(this.gl.RENDERER),
        version: this.gl.getParameter(this.gl.VERSION),
        maxTextureSize: this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE),
        maxViewportDims: this.gl.getParameter(this.gl.MAX_VIEWPORT_DIMS),
      };
    }

    return metrics;
  }
}
