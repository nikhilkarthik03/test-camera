export interface FlamCanvasOptions {
  width?: number;
  height?: number;
  antialias?: boolean;
  alpha?: boolean;
  premultipliedAlpha?: boolean;
  preserveDrawingBuffer?: boolean;
  powerPreference?: "default" | "high-performance" | "low-power";
  backgroundColor?: string;
  trackingType?: "image" | "object";
  video?: string;
  performanceMonitoring?: {
    enabled?: boolean;
    showUI?: boolean;
    logToConsole?: boolean;
    targetFPS?: number;
  };
  [key: string]: any;
}

export interface RenderContext {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  deltaTime: number;
  totalTime: number;
}

export type RenderCallback = (context: RenderContext) => void;
export type ResizeCallback = (width: number, height: number) => void;

// Camera and FBO related types

export interface TextureRendererOptions {
  vertexShader?: string;
  fragmentShader?: string;
  uniforms?: Record<string, any>;
}

export interface CameraHelperOptions {
  cameraConstraints?: MediaStreamConstraints;
  fboOptions?: Partial<FBOOptions>;
  rendererOptions?: TextureRendererOptions;
  videoSource?: string;
}
export interface FBOOptions {
  width: number;
  height: number;
  format?: number;
  type?: number;
  internalFormat?: number;
  minFilter?: number;
  magFilter?: number;
  wrapS?: number;
  wrapT?: number;
  externalTex?: WebGLTexture;
}
export interface CameraFeedOptions {
  constraints?: MediaStreamConstraints;
  autoStart?: boolean;
}

export interface CameraCompositorConfig {
  cameraConstraints?: MediaStreamConstraints;
  fboOptions?: {
    width?: number;
    height?: number;
    format?: number;
    type?: number;
    internalFormat?: number;
  };
}
