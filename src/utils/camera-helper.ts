import type { CameraHelperOptions } from "../types";
import { CameraFeed } from "./camera-feed";
import { FBO } from "./fbo";
import { TextureRenderer } from "./texture-renderer";

export class CameraHelper {
  private gl: WebGL2RenderingContext;
  private cameraFeed: CameraFeed;
  private fbo: FBO | null = null;
  private renderer: TextureRenderer;
  private options: CameraHelperOptions;
  private isInitialized: boolean = false;
  private cameraTexture: WebGLTexture | null = null;
  private externalTex: WebGLTexture | null = null;

  constructor(gl: WebGL2RenderingContext, options: CameraHelperOptions = {}) {
    this.gl = gl;
    this.options = {
      cameraConstraints: {
        video: { facingMode: "environment" },
      },
      fboOptions: {},
      rendererOptions: {},
      ...options,
    };

    // Pass video source to CameraFeed if provided
    const videoSource = this.options.videoSource || null;
    this.cameraFeed = new CameraFeed(videoSource!);
    this.renderer = new TextureRenderer(gl, this.options.rendererOptions);
  }

  async initialize(): Promise<void> {
    try {
      await this.cameraFeed.initialize(this.options.cameraConstraints);

      // Create camera texture once during initialization
      this.cameraTexture = this.cameraFeed.createTexture(this.gl);
      if (!this.cameraTexture) {
        throw new Error("Failed to create camera texture");
      }

      this.createFBO();

      this.isInitialized = true;
    } catch (error) {
      console.error("Failed to initialize CameraHelper:", error);
      throw error;
    }
  }

  private createFBO(): void {
    const width = this.gl.canvas.width;
    const height = this.gl.canvas.height;

    if (width === 0 || height === 0) {
      console.warn("Camera dimensions not available");
      return;
    }

    this.fbo = new FBO(this.gl, {
      width,
      height,
      externalTex: this.externalTex!,
      ...this.options.fboOptions,
    });
  }

  render(): void {
    if (
      !this.isInitialized ||
      !this.cameraFeed.isReady() ||
      !this.cameraTexture
    ) {
      return;
    }
    const gl = this.gl;

    this.cameraFeed.updateTexture(gl);

    const textureWidth = this.cameraFeed.getWidth();
    const textureHeight = this.cameraFeed.getHeight();
    const canvasWidth = gl.canvas.width;
    const canvasHeight = gl.canvas.height;

    if (this.fbo) {
      // Render camera feed to FBO
      this.fbo!.bind();
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      this.renderer.render(
        this.cameraTexture,
        textureWidth,
        textureHeight,
        canvasWidth,
        canvasHeight
      );
      this.fbo!.unbind();

      // Render FBO texture to screen
      // const fboTexture = this.fbo!.getTexture();
      // if (fboTexture) {
      //   this.renderer.render(
      //     fboTexture,
      //     textureWidth,
      //     textureHeight,
      //     canvasWidth,
      //     canvasHeight
      //   );
      // }
    } else {
      // Render camera feed directly to screen
      // this.renderer.render(
      //   this.cameraTexture,
      //   textureWidth,
      //   textureHeight,
      //   canvasWidth,
      //   canvasHeight
      // );
    }
  }

  setExternalTex(tex: WebGLTexture): void {
    this.externalTex = tex;
  }

  resize(width: number, height: number): void {
    if (this.fbo) {
      this.fbo.resize(width, height);
    }
    this.renderer.updateCanvasSize(width, height);
  }

  getCameraFeed(): CameraFeed {
    return this.cameraFeed;
  }

  getFBO(): FBO | null {
    return this.fbo;
  }

  getRenderer(): TextureRenderer {
    return this.renderer;
  }

  destroy(): void {
    this.cameraFeed.stop();
    if (this.fbo) {
      this.fbo.destroy();
    }
    this.renderer.destroy();
    this.isInitialized = false;
  }
}
