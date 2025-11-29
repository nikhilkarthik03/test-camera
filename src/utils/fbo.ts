import type { FBOOptions } from "../types";

export class FBO {
  private gl: WebGL2RenderingContext;
  private framebuffer: WebGLFramebuffer | null = null;
  private texture: WebGLTexture | null = null;
  private renderbuffer: WebGLRenderbuffer | null = null;
  private width: number;
  private height: number;
  private options: FBOOptions;

  constructor(gl: WebGL2RenderingContext, options: FBOOptions) {
    this.gl = gl;
    this.options = {
      format: gl.RGBA,
      type: gl.UNSIGNED_BYTE,
      internalFormat: gl.RGBA,
      minFilter: gl.LINEAR,
      magFilter: gl.LINEAR,
      wrapS: gl.CLAMP_TO_EDGE,
      wrapT: gl.CLAMP_TO_EDGE,
      ...options,
    };
    this.width = options.width;
    this.height = options.height;
    this.create();
  }

  private create(): void {
    const gl = this.gl;
    console.log("External texture:", this.options.externalTex);

    // Create framebuffer
    this.framebuffer = gl.createFramebuffer();
    if (!this.framebuffer) {
      console.error("Failed to create framebuffer");
      return;
    }

    this.texture = this.options.externalTex!;

    if (!this.texture) {
      // Create new texture (fallback behavior)
      // this.texture = gl.createTexture();
      if (!this.texture) {
        console.error("Failed to create texture");
        return;
      }

      gl.bindTexture(gl.TEXTURE_2D, this.texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        this.options.internalFormat!,
        this.width,
        this.height,
        0,
        this.options.format!,
        this.options.type!,
        null
      );

      // Set texture parameters only for newly created textures
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        this.options.minFilter!
      );
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MAG_FILTER,
        this.options.magFilter!
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, this.options.wrapS!);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, this.options.wrapT!);

      console.log("Created new FBO texture");
    }

    // Create renderbuffer for depth
    this.renderbuffer = gl.createRenderbuffer();
    if (this.renderbuffer) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.renderbuffer);
      gl.renderbufferStorage(
        gl.RENDERBUFFER,
        gl.DEPTH_COMPONENT16, // Match the OpenGL ES version
        this.width,
        this.height
      );
    }

    // Bind framebuffer and attach texture and renderbuffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.framebuffer);

    // Attach the texture (external or newly created) to the framebuffer
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      this.texture,
      0
    );

    // Attach depth renderbuffer
    if (this.renderbuffer) {
      gl.framebufferRenderbuffer(
        gl.FRAMEBUFFER,
        gl.DEPTH_ATTACHMENT, // Match the OpenGL ES version
        gl.RENDERBUFFER,
        this.renderbuffer
      );
    }

    // Check framebuffer completeness
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      console.error("Framebuffer not complete:", status);
      throw new Error("Framebuffer not complete");
    }

    // Unbind framebuffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    console.log(
      `FBO created with ID: ${this.framebuffer}, attached texture: ${this.texture}`
    );
  }

  bind(): void {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.framebuffer);
    this.gl.viewport(0, 0, this.width, this.height);
  }

  unbind(): void {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, null);
  }

  getTexture(): WebGLTexture | null {
    return this.texture;
  }

  getWidth(): number {
    return this.width;
  }

  getHeight(): number {
    return this.height;
  }

  resize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    this.destroy();
    this.create();
  }

  destroy(): void {
    const gl = this.gl;

    if (this.texture) {
      gl.deleteTexture(this.texture);
      this.texture = null;
    }

    if (this.renderbuffer) {
      gl.deleteRenderbuffer(this.renderbuffer);
      this.renderbuffer = null;
    }

    if (this.framebuffer) {
      gl.deleteFramebuffer(this.framebuffer);
      this.framebuffer = null;
    }
  }
}
