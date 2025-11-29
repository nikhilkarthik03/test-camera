export class CameraFeed {
  private video: HTMLVideoElement;
  private texture: WebGLTexture | null = null;
  private isInitialized: boolean = false;
  private stream: MediaStream | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private videoSource: string | null = null;

  constructor(videoSource?: string) {
    this.video = document.createElement("video");
    this.video.autoplay = true;
    this.video.playsInline = true;
    this.video.muted = true;
    this.video.loop = true;
    this.videoSource = videoSource || null;
    this.video.crossOrigin = "anonymous";
  }

  async initialize(
    _constraints: MediaStreamConstraints = {
      video: { facingMode: "environment" },
    }
  ): Promise<void> {
    try {
      if (this.videoSource) {
        this.video.src = this.videoSource;
        return new Promise((resolve, reject) => {
          this.video.onloadedmetadata = () => {
            this.video.play();
            this.isInitialized = true;
            resolve();
          };
          this.video.onerror = reject;
        });
      } else {
        this.stream = await navigator.mediaDevices.getUserMedia(_constraints);
        this.video.srcObject = this.stream;

        return new Promise((resolve, reject) => {
          this.video.onloadedmetadata = () => {
            this.video.play();
            this.isInitialized = true;
            resolve();
          };
          this.video.onerror = reject;
        });
      }
    } catch (error) {
      console.error("Failed to access camera or load video:", error);
      throw error;
    }
  }

  createTexture(gl: WebGL2RenderingContext): WebGLTexture | null {
    if (!this.isInitialized) {
      console.error("Camera feed not initialized");
      return null;
    }

    this.gl = gl;

    this.texture = gl.createTexture();
    if (!this.texture) return null;

    gl.bindTexture(gl.TEXTURE_2D, this.texture);

    // Set texture parameters
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    // Upload initial video frame to texture
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.video
    );

    return this.texture;
  }

  updateTexture(gl: WebGL2RenderingContext): void {
    if (!this.texture || !this.isInitialized) return;

    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      this.video
    );
  }

  getTexture(): WebGLTexture | null {
    return this.texture;
  }

  getVideoElement(): HTMLVideoElement {
    return this.video;
  }

  getWidth(): number {
    return this.video.videoWidth;
  }

  getHeight(): number {
    return this.video.videoHeight;
  }

  isReady(): boolean {
    return this.isInitialized && this.video.readyState >= 2;
  }

  stop(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }

    // Clean up texture
    if (this.texture && this.gl) {
      this.gl.deleteTexture(this.texture);
      this.texture = null;
      this.gl = null;
    }

    this.isInitialized = false;
  }
}
