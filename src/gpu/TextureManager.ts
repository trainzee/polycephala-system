export interface PingPong {
  textures: [WebGLTexture, WebGLTexture];
  framebuffers: [WebGLFramebuffer, WebGLFramebuffer];
  width: number;
  height: number;
  current: 0 | 1;
}

export class TextureManager {
  private readonly gl: WebGL2RenderingContext;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
  }

  createFloatTexture(
    width: number,
    height: number,
    data: Float32Array | null = null,
    wrap: number = this.gl.CLAMP_TO_EDGE,
    filter: number = this.gl.NEAREST,
  ): WebGLTexture {
    const { gl } = this;
    const tex = gl.createTexture();
    if (!tex) throw new Error('Failed to create texture');

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.RGBA32F,
      width, height, 0,
      gl.RGBA, gl.FLOAT, data
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.bindTexture(gl.TEXTURE_2D, null);

    return tex;
  }

  createFramebuffer(texture: WebGLTexture): WebGLFramebuffer {
    const { gl } = this;
    const fb = gl.createFramebuffer();
    if (!fb) throw new Error('Failed to create framebuffer');

    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error(`Framebuffer incomplete: 0x${status.toString(16)}`);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return fb;
  }

  createPingPong(
    width: number,
    height: number,
    data: Float32Array | null = null,
    wrap: number = this.gl.CLAMP_TO_EDGE,
  ): PingPong {
    const texA = this.createFloatTexture(width, height, data, wrap);
    const texB = this.createFloatTexture(width, height, data, wrap);
    const fbA = this.createFramebuffer(texA);
    const fbB = this.createFramebuffer(texB);

    return {
      textures: [texA, texB],
      framebuffers: [fbA, fbB],
      width,
      height,
      current: 0,
    };
  }

  readTexture(pp: PingPong): WebGLTexture {
    return pp.textures[pp.current];
  }

  writeFramebuffer(pp: PingPong): WebGLFramebuffer {
    return pp.framebuffers[1 - pp.current];
  }

  swap(pp: PingPong): void {
    pp.current = (1 - pp.current) as 0 | 1;
  }
}
