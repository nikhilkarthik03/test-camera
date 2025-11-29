import type { TextureRendererOptions } from "../types";
import { WebGLUtils } from "./webgl-utils";

export class TextureRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram | null = null;
  private vertexBuffer: WebGLBuffer | null = null;
  private indexBuffer: WebGLBuffer | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private uniforms: Map<string, WebGLUniformLocation | null> = new Map();
  private options: TextureRendererOptions;

  // Default shaders
  private static readonly DEFAULT_VERTEX_SHADER = `#version 300 es
    in vec2 a_position;
    in vec2 a_texCoord;
    out vec2 v_texCoord;
    uniform vec2 u_aspectRatio;
    void main() {
      vec2 scaledPosition = a_position * u_aspectRatio ;
      gl_Position = vec4(scaledPosition, 0.0, 1.0);
      v_texCoord = vec2(a_texCoord.x,a_texCoord.y);
    }
  `;

  private static readonly DEFAULT_FRAGMENT_SHADER = `#version 300 es
    precision mediump float;
    
    in vec2 v_texCoord;
    out vec4 fragColor;
    
    uniform sampler2D u_texture;
    
    void main() {
      fragColor = texture(u_texture, v_texCoord);
    }
  `;

  constructor(
    gl: WebGL2RenderingContext,
    options: TextureRendererOptions = {}
  ) {
    this.gl = gl;
    this.options = options;
    this.initialize();
  }

  private initialize(): void {
    const gl = this.gl;

    // Create shaders
    const vertexShader = WebGLUtils.createShader(
      gl,
      gl.VERTEX_SHADER,
      this.options.vertexShader || TextureRenderer.DEFAULT_VERTEX_SHADER
    );

    const fragmentShader = WebGLUtils.createShader(
      gl,
      gl.FRAGMENT_SHADER,
      this.options.fragmentShader || TextureRenderer.DEFAULT_FRAGMENT_SHADER
    );

    if (!vertexShader || !fragmentShader) {
      console.error("Failed to create shaders");
      return;
    }

    // Create program
    this.program = WebGLUtils.createProgram(gl, vertexShader, fragmentShader);
    if (!this.program) {
      console.error("Failed to create program");
      return;
    }
    this.createVAO();
    this.setupUniforms();
  }

  private createVAO(): void {
    const gl = this.gl;

    this.vao = gl.createVertexArray();
    if (!this.vao) {
      console.error("Failed to create VAO");
      return;
    }

    // Bind VAO to capture all subsequent vertex attribute state
    gl.bindVertexArray(this.vao);

    // Create buffers
    this.createBuffers();
    this.setupAttributes();
    gl.bindVertexArray(null);
  }

  private createBuffers(): void {
    const gl = this.gl;

    // Full-screen quad vertices (position + texCoord)
    const vertices = new Float32Array([
      // x,    y,    u,    v
      -1.0,
      -1.0,
      0.0,
      1.0, // bottom-left
      1.0,
      -1.0,
      1.0,
      1.0, // bottom-right
      1.0,
      1.0,
      1.0,
      0.0, // top-right
      -1.0,
      1.0,
      0.0,
      0.0, // top-left
    ]);

    const indices = new Uint16Array([0, 1, 2, 0, 2, 3]);

    this.vertexBuffer = WebGLUtils.createBuffer(gl, vertices);
    this.indexBuffer = WebGLUtils.createBuffer(
      gl,
      indices,
      gl.ELEMENT_ARRAY_BUFFER
    );
  }

  private setupAttributes(): void {
    if (!this.program || !this.vertexBuffer || !this.indexBuffer) return;

    const gl = this.gl;
    gl.useProgram(this.program);

    const positionLocation = gl.getAttribLocation(this.program, "a_position");
    const texCoordLocation = gl.getAttribLocation(this.program, "a_texCoord");

    // Bind vertex buffer
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);

    // Setup position attribute (2 floats, stride 16 bytes, offset 0)
    if (positionLocation !== -1) {
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 16, 0);
    }

    // Setup texture coordinate attribute (2 floats, stride 16 bytes, offset 8)
    if (texCoordLocation !== -1) {
      gl.enableVertexAttribArray(texCoordLocation);
      gl.vertexAttribPointer(texCoordLocation, 2, gl.FLOAT, false, 16, 8);
    }

    // Bind index buffer
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.indexBuffer);
  }

  private setupUniforms(): void {
    if (!this.program) return;

    const gl = this.gl;
    gl.useProgram(this.program);

    // Get uniform locations
    const textureLocation = gl.getUniformLocation(this.program, "u_texture");
    this.uniforms.set("u_texture", textureLocation);

    const aspectRatioLocation = gl.getUniformLocation(
      this.program,
      "u_aspectRatio"
    );
    this.uniforms.set("u_aspectRatio", aspectRatioLocation);
  }

  setUniform(name: string, value: any): void {
    if (!this.program) return;

    const gl = this.gl;
    const location = this.uniforms.get(name);
    if (location === null || location === undefined) return;

    gl.useProgram(this.program);

    if (typeof value === "number") {
      gl.uniform1f(location, value);
    } else if (Array.isArray(value)) {
      if (value.length === 2) {
        gl.uniform2f(location, value[0], value[1]);
      } else if (value.length === 3) {
        gl.uniform3f(location, value[0], value[1], value[2]);
      } else if (value.length === 4) {
        gl.uniform4f(location, value[0], value[1], value[2], value[3]);
      }
    } else if (typeof value === "boolean") {
      gl.uniform1i(location, value ? 1 : 0);
    }
  }

  setAspectRatio(
    textureWidth: number,
    textureHeight: number,
    canvasWidth: number,
    canvasHeight: number
  ): void {
    const textureAspect = textureWidth / textureHeight;
    const canvasAspect = canvasWidth / canvasHeight;

    let scaleX = 1.0;
    let scaleY = 1.0;

    if (textureAspect > canvasAspect) {
      scaleX = 1.0;
      scaleY = canvasAspect / textureAspect;
    } else {
      scaleX = textureAspect / canvasAspect;
      scaleY = 1.0;
    }
    this.setUniform("u_aspectRatio", [scaleX, scaleY]);
  }

  render(
    texture: WebGLTexture,
    textureWidth: number,
    textureHeight: number,
    canvasWidth: number,
    canvasHeight: number,
    textureUnit: number = 0
  ): void {
    if (!this.program || !this.vao) {
      console.error("TextureRenderer not properly initialized");
      return;
    }

    const gl = this.gl;

    // Use program and bind VAO (this restores all vertex attribute state)
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    // Set aspect ratio uniform
    this.setAspectRatio(textureWidth, textureHeight, canvasWidth, canvasHeight);

    // Bind texture
    gl.activeTexture(gl.TEXTURE0 + textureUnit);
    gl.bindTexture(gl.TEXTURE_2D, texture);

    const textureLocation = this.uniforms.get("u_texture");
    if (textureLocation !== null && textureLocation !== undefined) {
      gl.uniform1i(textureLocation, textureUnit);
    }

    // Draw elements (VAO already has all buffer bindings)
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);

    // Unbind VAO
    gl.bindVertexArray(null);
  }

  updateCanvasSize(canvasWidth: number, canvasHeight: number): void {
    this.gl.viewport(0, 0, canvasWidth, canvasHeight);
  }

  getCanvasDimensions(): { width: number; height: number } {
    const canvas = this.gl.canvas as HTMLCanvasElement;
    return {
      width: canvas.width,
      height: canvas.height,
    };
  }

  destroy(): void {
    const gl = this.gl;

    if (this.vao) {
      gl.deleteVertexArray(this.vao);
      this.vao = null;
    }

    if (this.vertexBuffer) {
      gl.deleteBuffer(this.vertexBuffer);
      this.vertexBuffer = null;
    }

    if (this.indexBuffer) {
      gl.deleteBuffer(this.indexBuffer);
      this.indexBuffer = null;
    }

    if (this.program) {
      gl.deleteProgram(this.program);
      this.program = null;
    }

    this.uniforms.clear();
  }
}
