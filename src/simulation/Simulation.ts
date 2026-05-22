import { WebGLContext } from '../gpu/WebGLContext';
import { TextureManager, PingPong } from '../gpu/TextureManager';
import { params } from './params';
import { getPalette, packPalette, MAX_PALETTE_STOPS } from '../render/palettes';
import { loadMaskImage, buildMaskTexture } from '../io/imageMask';

import quadVert from '../gpu/shaders/quad.vert.glsl?raw';
import agentFrag from '../gpu/shaders/agent.frag.glsl?raw';
import depositVert from '../gpu/shaders/deposit.vert.glsl?raw';
import depositFrag from '../gpu/shaders/deposit.frag.glsl?raw';
import diffusionFrag from '../gpu/shaders/diffusion.frag.glsl?raw';
import grayScottFrag from '../gpu/shaders/gray_scott.frag.glsl?raw';
import displayFrag from '../gpu/shaders/display.frag.glsl?raw';
import bloomBrightFrag from '../gpu/shaders/bloom_bright.frag.glsl?raw';
import bloomBlurFrag from '../gpu/shaders/bloom_blur.frag.glsl?raw';
import bloomCompositeFrag from '../gpu/shaders/bloom_composite.frag.glsl?raw';
import brushFrag from '../gpu/shaders/brush.frag.glsl?raw';
import substrateBrushFrag from '../gpu/shaders/substrate_brush.frag.glsl?raw';
import substrateDecayFrag from '../gpu/shaders/substrate_decay.frag.glsl?raw';
import maskSubstrateFrag from '../gpu/shaders/mask_substrate.frag.glsl?raw';
import maskSeedFrag from '../gpu/shaders/mask_seed.frag.glsl?raw';

const AGENT_TEX_SIZE = 768;
const AGENT_COUNT = AGENT_TEX_SIZE * AGENT_TEX_SIZE;

export class Simulation {
  private readonly gl: WebGL2RenderingContext;
  private readonly texMgr: TextureManager;

  private readonly agentProgram: WebGLProgram;
  private readonly depositProgram: WebGLProgram;
  private readonly diffusionProgram: WebGLProgram;
  private readonly grayScottProgram: WebGLProgram;
  private readonly displayProgram: WebGLProgram;
  private readonly bloomBrightProgram: WebGLProgram;
  private readonly bloomBlurProgram: WebGLProgram;
  private readonly bloomCompositeProgram: WebGLProgram;
  private readonly brushProgram: WebGLProgram;
  private readonly substrateBrushProgram: WebGLProgram;
  private readonly substrateDecayProgram: WebGLProgram;
  private readonly maskSubstrateProgram: WebGLProgram;
  private readonly maskSeedProgram: WebGLProgram;

  private readonly agentU: {
    uAgentState: WebGLUniformLocation;
    uTrailMap: WebGLUniformLocation;
    uSubstrateField: WebGLUniformLocation;
    uTrailSize: WebGLUniformLocation;
    uSA: WebGLUniformLocation;
    uSO: WebGLUniformLocation;
    uRA: WebGLUniformLocation;
    uSS: WebGLUniformLocation;
    uTime: WebGLUniformLocation;
    uSA_amp: WebGLUniformLocation;
    uSA_exp: WebGLUniformLocation;
    uSO_amp: WebGLUniformLocation;
    uSO_exp: WebGLUniformLocation;
    uRA_amp: WebGLUniformLocation;
    uRA_exp: WebGLUniformLocation;
    uSS_amp: WebGLUniformLocation;
    uSS_exp: WebGLUniformLocation;
    uBiasForward: WebGLUniformLocation;
    uBiasLateral: WebGLUniformLocation;
    uSenseG: WebGLUniformLocation;
    uPhenotypeJitter: WebGLUniformLocation;
    uInertia: WebGLUniformLocation;
    uAgentVel: WebGLUniformLocation;
  };
  private readonly depositU: {
    uAgentState: WebGLUniformLocation;
    uAgentTexSize: WebGLUniformLocation;
    uPointSize: WebGLUniformLocation;
    uDepositAmount: WebGLUniformLocation;
    uVDepositRatio: WebGLUniformLocation;
    uSubstrateField: WebGLUniformLocation;
  };
  private readonly diffusionU: {
    uTrailMap: WebGLUniformLocation;
    uTexelSize: WebGLUniformLocation;
    uDecayFactor: WebGLUniformLocation;
    uDiffuseStrength: WebGLUniformLocation;
    uTemporalLag: WebGLUniformLocation;
  };
  private readonly grayScottU: {
    uTrailMap: WebGLUniformLocation;
    uTexelSize: WebGLUniformLocation;
    uF: WebGLUniformLocation;
    uK: WebGLUniformLocation;
    uDu: WebGLUniformLocation;
    uDv: WebGLUniformLocation;
    uDt: WebGLUniformLocation;
    uPresenceDecay: WebGLUniformLocation;
  };
  private readonly displayU: {
    uTrailMap: WebGLUniformLocation;
    uSubstrateField: WebGLUniformLocation;
    uBrightness: WebGLUniformLocation;
    uLowCompression: WebGLUniformLocation;
    uSoftness: WebGLUniformLocation;
    uHighSharpening: WebGLUniformLocation;
    uShowDiff: WebGLUniformLocation;
    uPaletteStops: WebGLUniformLocation;
    uPaletteCount: WebGLUniformLocation;
    uTemporalGain: WebGLUniformLocation;
    uTemporalHighlight: WebGLUniformLocation;
    uShowSubstrate: WebGLUniformLocation;
  };

  private readonly paletteBuf = new Float32Array(MAX_PALETTE_STOPS * 3);
  private readonly bloomBrightU: {
    uSource: WebGLUniformLocation;
    uThreshold: WebGLUniformLocation;
    uSoftKnee: WebGLUniformLocation;
  };
  private readonly bloomBlurU: {
    uSource: WebGLUniformLocation;
    uTexelSize: WebGLUniformLocation;
    uDirection: WebGLUniformLocation;
    uRadius: WebGLUniformLocation;
  };
  private readonly bloomCompositeU: {
    uOriginal: WebGLUniformLocation;
    uBloom: WebGLUniformLocation;
    uStrength: WebGLUniformLocation;
  };
  private readonly brushU: {
    uBrushPos: WebGLUniformLocation;
    uTrailSize: WebGLUniformLocation;
    uBrushRadius: WebGLUniformLocation;
    uBrushStrength: WebGLUniformLocation;
  };
  private readonly substrateBrushU: {
    uSubstrate: WebGLUniformLocation;
    uBrushPos: WebGLUniformLocation;
    uTrailSize: WebGLUniformLocation;
    uBrushRadius: WebGLUniformLocation;
    uBrushTarget: WebGLUniformLocation;
    uBrushChannel: WebGLUniformLocation;
  };
  private readonly substrateDecayU: {
    uSubstrate: WebGLUniformLocation;
    uDecayRate: WebGLUniformLocation;
  };
  private readonly maskSubstrateU: {
    uMaskImage: WebGLUniformLocation;
    uSubstrate: WebGLUniformLocation;
    uMode: WebGLUniformLocation;
    uThreshold: WebGLUniformLocation;
    uStrength: WebGLUniformLocation;
    uInvert: WebGLUniformLocation;
  };
  private readonly maskSeedU: {
    uMaskImage: WebGLUniformLocation;
    uStrength: WebGLUniformLocation;
    uInvert: WebGLUniformLocation;
  };

  private readonly agentPP: PingPong;
  private trailPP: PingPong;

  private readonly agentVelTex: [WebGLTexture, WebGLTexture];
  private readonly agentMRTFB: [WebGLFramebuffer, WebGLFramebuffer];

  private substratePP: PingPong;

  private maskTex: WebGLTexture | null = null;

  private maskSourceImg: HTMLImageElement | null = null;

  private displayTex: WebGLTexture;
  private displayFB: WebGLFramebuffer;
  private bloomPP: PingPong;

  private readonly emptyVAO: WebGLVertexArrayObject;

  onFrameStart: (() => void) | null = null;

  private static readonly FPS_WINDOW = 60;
  private frameTimes: number[] = [];

  getFps(): number {
    const n = this.frameTimes.length;
    if (n < 2) return 0;
    const span = this.frameTimes[n - 1] - this.frameTimes[0];
    if (span <= 0) return 0;
    return ((n - 1) / span) * 1000;
  }

  private rafId = 0;
  private running = false;
  private frameCount = 0;

  private trailWidth: number;
  private trailHeight: number;

  constructor(ctx: WebGLContext, trailWidth: number, trailHeight: number) {
    const { gl } = ctx;
    this.gl = gl;
    this.texMgr = new TextureManager(gl);
    this.trailWidth = trailWidth;
    this.trailHeight = trailHeight;

    this.agentProgram = ctx.createProgram(quadVert, agentFrag);
    this.depositProgram = ctx.createProgram(depositVert, depositFrag);
    this.diffusionProgram = ctx.createProgram(quadVert, diffusionFrag);
    this.grayScottProgram = ctx.createProgram(quadVert, grayScottFrag);
    this.displayProgram = ctx.createProgram(quadVert, displayFrag);
    this.bloomBrightProgram = ctx.createProgram(quadVert, bloomBrightFrag);
    this.bloomBlurProgram = ctx.createProgram(quadVert, bloomBlurFrag);
    this.bloomCompositeProgram = ctx.createProgram(quadVert, bloomCompositeFrag);
    this.brushProgram = ctx.createProgram(quadVert, brushFrag);
    this.substrateBrushProgram = ctx.createProgram(quadVert, substrateBrushFrag);
    this.substrateDecayProgram = ctx.createProgram(quadVert, substrateDecayFrag);
    this.maskSubstrateProgram = ctx.createProgram(quadVert, maskSubstrateFrag);
    this.maskSeedProgram = ctx.createProgram(quadVert, maskSeedFrag);

    this.agentU = {
      uAgentState:     ctx.getUniformLocation(this.agentProgram, 'uAgentState'),
      uTrailMap:       ctx.getUniformLocation(this.agentProgram, 'uTrailMap'),
      uSubstrateField: ctx.getUniformLocation(this.agentProgram, 'uSubstrateField'),
      uTrailSize:      ctx.getUniformLocation(this.agentProgram, 'uTrailSize'),
      uSA:         ctx.getUniformLocation(this.agentProgram, 'uSA'),
      uSO:         ctx.getUniformLocation(this.agentProgram, 'uSO'),
      uRA:         ctx.getUniformLocation(this.agentProgram, 'uRA'),
      uSS:         ctx.getUniformLocation(this.agentProgram, 'uSS'),
      uTime:       ctx.getUniformLocation(this.agentProgram, 'uTime'),
      uSA_amp:     ctx.getUniformLocation(this.agentProgram, 'uSA_amp'),
      uSA_exp:     ctx.getUniformLocation(this.agentProgram, 'uSA_exp'),
      uSO_amp:     ctx.getUniformLocation(this.agentProgram, 'uSO_amp'),
      uSO_exp:     ctx.getUniformLocation(this.agentProgram, 'uSO_exp'),
      uRA_amp:     ctx.getUniformLocation(this.agentProgram, 'uRA_amp'),
      uRA_exp:     ctx.getUniformLocation(this.agentProgram, 'uRA_exp'),
      uSS_amp:     ctx.getUniformLocation(this.agentProgram, 'uSS_amp'),
      uSS_exp:     ctx.getUniformLocation(this.agentProgram, 'uSS_exp'),
      uBiasForward: ctx.getUniformLocation(this.agentProgram, 'uBiasForward'),
      uBiasLateral: ctx.getUniformLocation(this.agentProgram, 'uBiasLateral'),
      uSenseG:      ctx.getUniformLocation(this.agentProgram, 'uSenseG'),
      uPhenotypeJitter: ctx.getUniformLocation(this.agentProgram, 'uPhenotypeJitter'),
      uInertia:     ctx.getUniformLocation(this.agentProgram, 'uInertia'),
      uAgentVel:    ctx.getUniformLocation(this.agentProgram, 'uAgentVel'),
    };
    this.depositU = {
      uAgentState:     ctx.getUniformLocation(this.depositProgram, 'uAgentState'),
      uAgentTexSize:   ctx.getUniformLocation(this.depositProgram, 'uAgentTexSize'),
      uPointSize:      ctx.getUniformLocation(this.depositProgram, 'uPointSize'),
      uDepositAmount:  ctx.getUniformLocation(this.depositProgram, 'uDepositAmount'),
      uVDepositRatio:  ctx.getUniformLocation(this.depositProgram, 'uVDepositRatio'),
      uSubstrateField: ctx.getUniformLocation(this.depositProgram, 'uSubstrateField'),
    };
    this.diffusionU = {
      uTrailMap:        ctx.getUniformLocation(this.diffusionProgram, 'uTrailMap'),
      uTexelSize:       ctx.getUniformLocation(this.diffusionProgram, 'uTexelSize'),
      uDecayFactor:     ctx.getUniformLocation(this.diffusionProgram, 'uDecayFactor'),
      uDiffuseStrength: ctx.getUniformLocation(this.diffusionProgram, 'uDiffuseStrength'),
      uTemporalLag:     ctx.getUniformLocation(this.diffusionProgram, 'uTemporalLag'),
    };
    this.grayScottU = {
      uTrailMap:      ctx.getUniformLocation(this.grayScottProgram, 'uTrailMap'),
      uTexelSize:     ctx.getUniformLocation(this.grayScottProgram, 'uTexelSize'),
      uF:             ctx.getUniformLocation(this.grayScottProgram, 'uF'),
      uK:             ctx.getUniformLocation(this.grayScottProgram, 'uK'),
      uDu:            ctx.getUniformLocation(this.grayScottProgram, 'uDu'),
      uDv:            ctx.getUniformLocation(this.grayScottProgram, 'uDv'),
      uDt:            ctx.getUniformLocation(this.grayScottProgram, 'uDt'),
      uPresenceDecay: ctx.getUniformLocation(this.grayScottProgram, 'uPresenceDecay'),
    };
    this.displayU = {
      uTrailMap:          ctx.getUniformLocation(this.displayProgram, 'uTrailMap'),
      uSubstrateField:    ctx.getUniformLocation(this.displayProgram, 'uSubstrateField'),
      uBrightness:        ctx.getUniformLocation(this.displayProgram, 'uBrightness'),
      uLowCompression:    ctx.getUniformLocation(this.displayProgram, 'uLowCompression'),
      uSoftness:          ctx.getUniformLocation(this.displayProgram, 'uSoftness'),
      uHighSharpening:    ctx.getUniformLocation(this.displayProgram, 'uHighSharpening'),
      uShowDiff:          ctx.getUniformLocation(this.displayProgram, 'uShowDiff'),
      uPaletteStops:      ctx.getUniformLocation(this.displayProgram, 'uPaletteStops[0]'),
      uPaletteCount:      ctx.getUniformLocation(this.displayProgram, 'uPaletteCount'),
      uTemporalGain:      ctx.getUniformLocation(this.displayProgram, 'uTemporalGain'),
      uTemporalHighlight: ctx.getUniformLocation(this.displayProgram, 'uTemporalHighlight'),
      uShowSubstrate:     ctx.getUniformLocation(this.displayProgram, 'uShowSubstrate'),
    };
    this.bloomBrightU = {
      uSource:    ctx.getUniformLocation(this.bloomBrightProgram, 'uSource'),
      uThreshold: ctx.getUniformLocation(this.bloomBrightProgram, 'uThreshold'),
      uSoftKnee:  ctx.getUniformLocation(this.bloomBrightProgram, 'uSoftKnee'),
    };
    this.bloomBlurU = {
      uSource:    ctx.getUniformLocation(this.bloomBlurProgram, 'uSource'),
      uTexelSize: ctx.getUniformLocation(this.bloomBlurProgram, 'uTexelSize'),
      uDirection: ctx.getUniformLocation(this.bloomBlurProgram, 'uDirection'),
      uRadius:    ctx.getUniformLocation(this.bloomBlurProgram, 'uRadius'),
    };
    this.bloomCompositeU = {
      uOriginal: ctx.getUniformLocation(this.bloomCompositeProgram, 'uOriginal'),
      uBloom:    ctx.getUniformLocation(this.bloomCompositeProgram, 'uBloom'),
      uStrength: ctx.getUniformLocation(this.bloomCompositeProgram, 'uStrength'),
    };
    this.brushU = {
      uBrushPos:      ctx.getUniformLocation(this.brushProgram, 'uBrushPos'),
      uTrailSize:     ctx.getUniformLocation(this.brushProgram, 'uTrailSize'),
      uBrushRadius:   ctx.getUniformLocation(this.brushProgram, 'uBrushRadius'),
      uBrushStrength: ctx.getUniformLocation(this.brushProgram, 'uBrushStrength'),
    };
    this.substrateBrushU = {
      uSubstrate:    ctx.getUniformLocation(this.substrateBrushProgram, 'uSubstrate'),
      uBrushPos:     ctx.getUniformLocation(this.substrateBrushProgram, 'uBrushPos'),
      uTrailSize:    ctx.getUniformLocation(this.substrateBrushProgram, 'uTrailSize'),
      uBrushRadius:  ctx.getUniformLocation(this.substrateBrushProgram, 'uBrushRadius'),
      uBrushTarget:  ctx.getUniformLocation(this.substrateBrushProgram, 'uBrushTarget'),
      uBrushChannel: ctx.getUniformLocation(this.substrateBrushProgram, 'uBrushChannel'),
    };
    this.substrateDecayU = {
      uSubstrate: ctx.getUniformLocation(this.substrateDecayProgram, 'uSubstrate'),
      uDecayRate: ctx.getUniformLocation(this.substrateDecayProgram, 'uDecayRate'),
    };
    this.maskSubstrateU = {
      uMaskImage: ctx.getUniformLocation(this.maskSubstrateProgram, 'uMaskImage'),
      uSubstrate: ctx.getUniformLocation(this.maskSubstrateProgram, 'uSubstrate'),
      uMode:      ctx.getUniformLocation(this.maskSubstrateProgram, 'uMode'),
      uThreshold: ctx.getUniformLocation(this.maskSubstrateProgram, 'uThreshold'),
      uStrength:  ctx.getUniformLocation(this.maskSubstrateProgram, 'uStrength'),
      uInvert:    ctx.getUniformLocation(this.maskSubstrateProgram, 'uInvert'),
    };
    this.maskSeedU = {
      uMaskImage: ctx.getUniformLocation(this.maskSeedProgram, 'uMaskImage'),
      uStrength:  ctx.getUniformLocation(this.maskSeedProgram, 'uStrength'),
      uInvert:    ctx.getUniformLocation(this.maskSeedProgram, 'uInvert'),
    };

    const data = new Float32Array(AGENT_COUNT * 4);
    for (let i = 0; i < AGENT_COUNT; i++) {
      const off = i * 4;
      data[off]     = Math.random();
      data[off + 1] = Math.random();
      data[off + 2] = Math.random() * Math.PI * 2;
      data[off + 3] = Math.random();
    }

    this.agentPP = this.texMgr.createPingPong(AGENT_TEX_SIZE, AGENT_TEX_SIZE, data);
    this.trailPP = this.texMgr.createPingPong(trailWidth, trailHeight, null, this.gl.REPEAT);

    const velTexA = this.texMgr.createFloatTexture(AGENT_TEX_SIZE, AGENT_TEX_SIZE);
    const velTexB = this.texMgr.createFloatTexture(AGENT_TEX_SIZE, AGENT_TEX_SIZE);
    this.agentVelTex = [velTexA, velTexB];
    this.agentMRTFB = [
      this.createMRTFramebuffer(this.agentPP.textures[0], velTexA),
      this.createMRTFramebuffer(this.agentPP.textures[1], velTexB),
    ];

    const substrateInit = new Float32Array(trailWidth * trailHeight * 4);
    substrateInit.fill(1.0);
    this.substratePP = this.texMgr.createPingPong(trailWidth, trailHeight, substrateInit, gl.CLAMP_TO_EDGE);

    this.displayTex = this.texMgr.createFloatTexture(trailWidth, trailHeight, null, gl.CLAMP_TO_EDGE, gl.NEAREST);
    this.displayFB = this.texMgr.createFramebuffer(this.displayTex);
    const bloomW = Math.max(1, Math.floor(trailWidth / 2));
    const bloomH = Math.max(1, Math.floor(trailHeight / 2));
    this.bloomPP = {
      textures: [
        this.texMgr.createFloatTexture(bloomW, bloomH, null, gl.CLAMP_TO_EDGE, gl.NEAREST),
        this.texMgr.createFloatTexture(bloomW, bloomH, null, gl.CLAMP_TO_EDGE, gl.NEAREST),
      ],
      framebuffers: [null!, null!],
      width: bloomW,
      height: bloomH,
      current: 0,
    };
    this.bloomPP.framebuffers[0] = this.texMgr.createFramebuffer(this.bloomPP.textures[0]);
    this.bloomPP.framebuffers[1] = this.texMgr.createFramebuffer(this.bloomPP.textures[1]);

    const vao = gl.createVertexArray();
    if (!vao) throw new Error('Failed to create VAO');
    this.emptyVAO = vao;

    console.log(`Simulation initialized: ${AGENT_COUNT} agents, trail ${trailWidth}×${trailHeight}`);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.frame();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  reset(): void {
    const { gl } = this;

    const data = new Float32Array(AGENT_COUNT * 4);
    for (let i = 0; i < AGENT_COUNT; i++) {
      const off = i * 4;
      data[off]     = Math.random();
      data[off + 1] = Math.random();
      data[off + 2] = Math.random() * Math.PI * 2;
      data[off + 3] = Math.random();
    }

    for (const tex of this.agentPP.textures) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, AGENT_TEX_SIZE, AGENT_TEX_SIZE, gl.RGBA, gl.FLOAT, data);
    }
    this.agentPP.current = 0;

    const zeroVel = new Float32Array(AGENT_COUNT * 4);
    for (const tex of this.agentVelTex) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, AGENT_TEX_SIZE, AGENT_TEX_SIZE, gl.RGBA, gl.FLOAT, zeroVel);
    }

    this.clearTrail();

    this.clearSubstrate();
  }

  async setMaskImage(file: File): Promise<void> {
    const result = await loadMaskImage(
      this.gl, file, this.trailWidth, this.trailHeight,
    );
    if (this.maskTex) this.gl.deleteTexture(this.maskTex);
    this.maskTex = result.texture;
    this.maskSourceImg = result.source;
    params.maskHasImage = true;
    params.maskApplied = false;

    params.maskInvert = result.autoInvert;
    this.clearSubstrate();
    this.clearTrail();
  }

  refitMask(): void {
    if (!this.maskSourceImg) return;
    const result = buildMaskTexture(
      this.gl, this.maskSourceImg, this.trailWidth, this.trailHeight,
    );
    if (this.maskTex) this.gl.deleteTexture(this.maskTex);
    this.maskTex = result.texture;
  }

  applyMask(): void {
    if (!this.maskTex) return;
    const { gl } = this;

    this.clearTrail();
    this.clearSubstrate();

    const mode = Math.round(params.maskMode);
    const invert = params.maskInvert ? 1.0 : 0.0;

    gl.bindVertexArray(this.emptyVAO);

    if (mode === 1 || mode === 2 || mode === 3) {
      gl.useProgram(this.maskSubstrateProgram);
      gl.viewport(0, 0, this.trailWidth, this.trailHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.texMgr.writeFramebuffer(this.substratePP));

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.uniform1i(this.maskSubstrateU.uMaskImage, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.substratePP));
      gl.uniform1i(this.maskSubstrateU.uSubstrate, 1);

      gl.uniform1i(this.maskSubstrateU.uMode, mode);
      gl.uniform1f(this.maskSubstrateU.uThreshold, params.maskThreshold);
      gl.uniform1f(this.maskSubstrateU.uStrength, params.maskStrength);
      gl.uniform1f(this.maskSubstrateU.uInvert, invert);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.texMgr.swap(this.substratePP);
    }

    if (mode === 2) {
      gl.useProgram(this.maskSeedProgram);
      gl.viewport(0, 0, this.trailWidth, this.trailHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.trailPP.framebuffers[this.trailPP.current]);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.blendEquation(gl.FUNC_ADD);
      gl.colorMask(true, false, false, false);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
      gl.uniform1i(this.maskSeedU.uMaskImage, 0);

      gl.uniform1f(this.maskSeedU.uStrength, params.maskStrength);
      gl.uniform1f(this.maskSeedU.uInvert, params.maskInvert ? 1.0 : 0.0);

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.disable(gl.BLEND);
      gl.colorMask(true, true, true, true);
    }

    params.maskApplied = true;
  }

  clearMask(): void {
    const { gl } = this;
    if (this.maskTex) {
      gl.deleteTexture(this.maskTex);
      this.maskTex = null;
    }
    this.maskSourceImg = null;
    params.maskHasImage = false;
    params.maskApplied = false;
    this.clearSubstrate();
    this.clearTrail();
  }

  private clearTrail(): void {
    const { gl } = this;
    gl.clearColor(0, params.rdVSeed, 0, 0);
    for (const fb of this.trailPP.framebuffers) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.trailPP.current = 0;
  }

  clearSubstrate(): void {
    const { gl } = this;
    gl.clearColor(1, 1, 1, 1);
    for (const fb of this.substratePP.framebuffers) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.substratePP.current = 0;
  }

  resize(width: number, height: number): void {
    if (width === this.trailWidth && height === this.trailHeight) return;

    const { gl } = this;

    gl.deleteTexture(this.trailPP.textures[0]);
    gl.deleteTexture(this.trailPP.textures[1]);
    gl.deleteFramebuffer(this.trailPP.framebuffers[0]);
    gl.deleteFramebuffer(this.trailPP.framebuffers[1]);

    gl.deleteTexture(this.substratePP.textures[0]);
    gl.deleteTexture(this.substratePP.textures[1]);
    gl.deleteFramebuffer(this.substratePP.framebuffers[0]);
    gl.deleteFramebuffer(this.substratePP.framebuffers[1]);

    if (this.maskTex) {
      gl.deleteTexture(this.maskTex);
      this.maskTex = null;
    }
    params.maskApplied = false;

    gl.deleteTexture(this.displayTex);
    gl.deleteFramebuffer(this.displayFB);
    gl.deleteTexture(this.bloomPP.textures[0]);
    gl.deleteTexture(this.bloomPP.textures[1]);
    gl.deleteFramebuffer(this.bloomPP.framebuffers[0]);
    gl.deleteFramebuffer(this.bloomPP.framebuffers[1]);

    this.trailPP = this.texMgr.createPingPong(width, height, null, gl.REPEAT);
    this.trailWidth = width;
    this.trailHeight = height;

    const substrateInit = new Float32Array(width * height * 4);
    substrateInit.fill(1.0);
    this.substratePP = this.texMgr.createPingPong(width, height, substrateInit, gl.CLAMP_TO_EDGE);

    this.displayTex = this.texMgr.createFloatTexture(width, height, null, gl.CLAMP_TO_EDGE, gl.NEAREST);
    this.displayFB = this.texMgr.createFramebuffer(this.displayTex);
    const bloomW = Math.max(1, Math.floor(width / 2));
    const bloomH = Math.max(1, Math.floor(height / 2));
    this.bloomPP = {
      textures: [
        this.texMgr.createFloatTexture(bloomW, bloomH, null, gl.CLAMP_TO_EDGE, gl.NEAREST),
        this.texMgr.createFloatTexture(bloomW, bloomH, null, gl.CLAMP_TO_EDGE, gl.NEAREST),
      ],
      framebuffers: [null!, null!],
      width: bloomW,
      height: bloomH,
      current: 0,
    };
    this.bloomPP.framebuffers[0] = this.texMgr.createFramebuffer(this.bloomPP.textures[0]);
    this.bloomPP.framebuffers[1] = this.texMgr.createFramebuffer(this.bloomPP.textures[1]);

    if (this.maskSourceImg) this.refitMask();
  }

  private createMRTFramebuffer(stateTex: WebGLTexture, velTex: WebGLTexture): WebGLFramebuffer {
    const { gl } = this;
    const fb = gl.createFramebuffer();
    if (!fb) throw new Error('Failed to create MRT framebuffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, stateTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, velTex, 0);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error(`Agent MRT framebuffer incomplete: 0x${status.toString(16)}`);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return fb;
  }

  private frame(): void {
    const { gl } = this;

    this.onFrameStart?.();

    const now = performance.now();
    this.frameTimes.push(now);
    if (this.frameTimes.length > Simulation.FPS_WINDOW) {
      this.frameTimes.shift();
    }

    gl.bindVertexArray(this.emptyVAO);

    const simSteps = Math.max(1, Math.round(params.simStepsPerFrame));
    for (let step = 0; step < simSteps; step++) {

    gl.useProgram(this.agentProgram);
    gl.viewport(0, 0, AGENT_TEX_SIZE, AGENT_TEX_SIZE);

    const writeIdx = (1 - this.agentPP.current) as 0 | 1;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.agentMRTFB[writeIdx]);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.agentPP));
    gl.uniform1i(this.agentU.uAgentState, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.trailPP));
    gl.uniform1i(this.agentU.uTrailMap, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.substratePP));
    gl.uniform1i(this.agentU.uSubstrateField, 2);

    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, this.agentVelTex[this.agentPP.current]);
    gl.uniform1i(this.agentU.uAgentVel, 3);

    gl.uniform2f(this.agentU.uTrailSize, this.trailWidth, this.trailHeight);
    gl.uniform1f(this.agentU.uSA, params.SA);
    gl.uniform1f(this.agentU.uSO, params.SO);
    gl.uniform1f(this.agentU.uRA, params.RA);
    gl.uniform1f(this.agentU.uSS, params.SS);
    gl.uniform1f(this.agentU.uTime, this.frameCount++);
    gl.uniform1f(this.agentU.uSA_amp, params.SA_amp);
    gl.uniform1f(this.agentU.uSA_exp, params.SA_exp);
    gl.uniform1f(this.agentU.uSO_amp, params.SO_amp);
    gl.uniform1f(this.agentU.uSO_exp, params.SO_exp);
    gl.uniform1f(this.agentU.uRA_amp, params.RA_amp);
    gl.uniform1f(this.agentU.uRA_exp, params.RA_exp);
    gl.uniform1f(this.agentU.uSS_amp, params.SS_amp);
    gl.uniform1f(this.agentU.uSS_exp, params.SS_exp);
    gl.uniform1f(this.agentU.uBiasForward, params.biasForward);
    gl.uniform1f(this.agentU.uBiasLateral, params.biasLateral);
    gl.uniform1f(this.agentU.uPhenotypeJitter, params.phenotypeJitter);
    gl.uniform1f(this.agentU.uInertia, params.inertia);

    gl.uniform1f(this.agentU.uSenseG, params.useRD ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.texMgr.swap(this.agentPP);

    gl.drawBuffers([gl.COLOR_ATTACHMENT0]);

    if (step === 0 && params.brushActive && !params.brushBehaviour && params.brushStrength > 0.0) {
      gl.useProgram(this.brushProgram);
      gl.viewport(0, 0, this.trailWidth, this.trailHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.trailPP.framebuffers[this.trailPP.current]);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.blendEquation(gl.FUNC_ADD);
      gl.colorMask(true, false, false, false);

      gl.uniform2f(this.brushU.uBrushPos, params.brushX, params.brushY);
      gl.uniform2f(this.brushU.uTrailSize, this.trailWidth, this.trailHeight);
      gl.uniform1f(this.brushU.uBrushRadius, params.brushRadius);
      gl.uniform1f(this.brushU.uBrushStrength, params.brushStrength);

      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.disable(gl.BLEND);
      gl.colorMask(true, true, true, true);
    }

    if (step === 0 && params.brushActive && params.brushBehaviour) {
      gl.useProgram(this.substrateBrushProgram);
      gl.viewport(0, 0, this.trailWidth, this.trailHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.texMgr.writeFramebuffer(this.substratePP));

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.substratePP));
      gl.uniform1i(this.substrateBrushU.uSubstrate, 0);

      gl.uniform2f(this.substrateBrushU.uBrushPos, params.brushX, params.brushY);
      gl.uniform2f(this.substrateBrushU.uTrailSize, this.trailWidth, this.trailHeight);
      gl.uniform1f(this.substrateBrushU.uBrushRadius, params.brushRadius);
      gl.uniform1f(this.substrateBrushU.uBrushTarget, params.brushTarget);
      gl.uniform1i(this.substrateBrushU.uBrushChannel, Math.round(params.brushChannel));

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.texMgr.swap(this.substratePP);
    }

    if (step === 0 && params.substrateDecay > 0.0) {
      gl.useProgram(this.substrateDecayProgram);
      gl.viewport(0, 0, this.trailWidth, this.trailHeight);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.texMgr.writeFramebuffer(this.substratePP));

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.substratePP));
      gl.uniform1i(this.substrateDecayU.uSubstrate, 0);
      gl.uniform1f(this.substrateDecayU.uDecayRate, params.substrateDecay);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.texMgr.swap(this.substratePP);
    }

    if (step === 0 && params.maskApplied && this.maskTex) {
      const mode = Math.round(params.maskMode);

      if (mode === 0) {
        gl.useProgram(this.maskSeedProgram);
        gl.viewport(0, 0, this.trailWidth, this.trailHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.trailPP.framebuffers[this.trailPP.current]);

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.blendEquation(gl.FUNC_ADD);
        gl.colorMask(true, false, false, false);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
        gl.uniform1i(this.maskSeedU.uMaskImage, 0);

        gl.uniform1f(this.maskSeedU.uStrength, params.maskStrength * 0.005 * Math.max(1, Math.round(params.simStepsPerFrame)));
        gl.uniform1f(this.maskSeedU.uInvert, params.maskInvert ? 1.0 : 0.0);

        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.disable(gl.BLEND);
        gl.colorMask(true, true, true, true);
      }
    }

    gl.useProgram(this.depositProgram);
    gl.viewport(0, 0, this.trailWidth, this.trailHeight);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.trailPP.framebuffers[this.trailPP.current]);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.blendEquation(gl.FUNC_ADD);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.agentPP));
    gl.uniform1i(this.depositU.uAgentState, 0);
    gl.uniform1i(this.depositU.uAgentTexSize, AGENT_TEX_SIZE);
    gl.uniform1f(this.depositU.uVDepositRatio, params.useRD ? params.rdVDeposit : 0.0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.substratePP));
    gl.uniform1i(this.depositU.uSubstrateField, 1);

    gl.uniform1f(this.depositU.uPointSize, params.pointSize);
    gl.uniform1f(this.depositU.uDepositAmount, params.depositAmount);
    gl.drawArrays(gl.POINTS, 0, AGENT_COUNT);

    gl.disable(gl.BLEND);

    gl.viewport(0, 0, this.trailWidth, this.trailHeight);

    if (params.useRD) {

      gl.useProgram(this.grayScottProgram);
      gl.uniform2f(this.grayScottU.uTexelSize, 1.0 / this.trailWidth, 1.0 / this.trailHeight);
      gl.uniform1f(this.grayScottU.uF, params.rdF);
      gl.uniform1f(this.grayScottU.uK, params.rdK);
      gl.uniform1f(this.grayScottU.uDu, params.rdDu);
      gl.uniform1f(this.grayScottU.uDv, params.rdDv);
      gl.uniform1f(this.grayScottU.uDt, params.rdDt);

      const substeps = Math.max(1, Math.round(params.rdSubsteps));

      const perSubstepDecay = Math.pow(params.rdPresenceDecay, 1.0 / substeps);
      gl.uniform1f(this.grayScottU.uPresenceDecay, perSubstepDecay);
      for (let i = 0; i < substeps; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.texMgr.writeFramebuffer(this.trailPP));
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.trailPP));
        gl.uniform1i(this.grayScottU.uTrailMap, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        this.texMgr.swap(this.trailPP);
      }
    } else {

      gl.useProgram(this.diffusionProgram);
      gl.uniform2f(this.diffusionU.uTexelSize, 1.0 / this.trailWidth, 1.0 / this.trailHeight);
      gl.uniform1f(this.diffusionU.uDiffuseStrength, params.diffuseStrength);

      const steps = Math.max(1, Math.round(params.diffuseSteps));
      for (let i = 0; i < steps; i++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.texMgr.writeFramebuffer(this.trailPP));
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.trailPP));
        gl.uniform1i(this.diffusionU.uTrailMap, 0);
        gl.uniform1f(this.diffusionU.uDecayFactor, i === 0 ? params.decayFactor : 1.0);

        gl.uniform1f(this.diffusionU.uTemporalLag, i === 0 ? params.temporalLag : 0.0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        this.texMgr.swap(this.trailPP);
      }
    }

    }

    this.renderDisplay(null, this.trailWidth, this.trailHeight, this.displayTex, this.displayFB, this.bloomPP);
  }

  private renderDisplay(
    outputFB: WebGLFramebuffer | null,
    width: number,
    height: number,
    displayTex: WebGLTexture,
    displayFB: WebGLFramebuffer,
    bloomPP: PingPong,
  ): void {
    const { gl } = this;

    gl.useProgram(this.displayProgram);
    gl.viewport(0, 0, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, params.bloomEnabled ? displayFB : outputFB);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.trailPP));
    gl.uniform1i(this.displayU.uTrailMap, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texMgr.readTexture(this.substratePP));
    gl.uniform1i(this.displayU.uSubstrateField, 1);

    gl.uniform1f(this.displayU.uShowSubstrate, params.showSubstrate ? 1.0 : 0.0);
    gl.uniform1f(this.displayU.uBrightness, params.brightness);
    gl.uniform1f(this.displayU.uLowCompression, params.lowCompression);
    gl.uniform1f(this.displayU.uSoftness, params.softness);
    gl.uniform1f(this.displayU.uHighSharpening, params.highSharpening);
    gl.uniform1f(this.displayU.uShowDiff, params.rdShowDiff && params.useRD ? 1.0 : 0.0);

    const palette = getPalette(params.paletteName);
    const stopCount = packPalette(palette, this.paletteBuf);
    gl.uniform3fv(this.displayU.uPaletteStops, this.paletteBuf);
    gl.uniform1i(this.displayU.uPaletteCount, stopCount);

    gl.uniform1f(this.displayU.uTemporalGain, params.temporalGain);
    gl.uniform1f(this.displayU.uTemporalHighlight, params.useRD ? 0.0 : params.temporalHighlight);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    if (!params.bloomEnabled) return;

    const bw = bloomPP.width;
    const bh = bloomPP.height;

    gl.useProgram(this.bloomBrightProgram);
    gl.viewport(0, 0, bw, bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomPP.framebuffers[0]);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, displayTex);
    gl.uniform1i(this.bloomBrightU.uSource, 0);
    gl.uniform1f(this.bloomBrightU.uThreshold, params.bloomThreshold);
    gl.uniform1f(this.bloomBrightU.uSoftKnee, 0.1);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(this.bloomBlurProgram);
    gl.viewport(0, 0, bw, bh);
    gl.uniform2f(this.bloomBlurU.uTexelSize, 1.0 / bw, 1.0 / bh);
    gl.uniform1f(this.bloomBlurU.uRadius, params.bloomRadius);

    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomPP.framebuffers[1]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, bloomPP.textures[0]);
    gl.uniform1i(this.bloomBlurU.uSource, 0);
    gl.uniform2f(this.bloomBlurU.uDirection, 1.0, 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomPP.framebuffers[0]);
    gl.bindTexture(gl.TEXTURE_2D, bloomPP.textures[1]);
    gl.uniform2f(this.bloomBlurU.uDirection, 0.0, 1.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(this.bloomCompositeProgram);
    gl.viewport(0, 0, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, outputFB);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, displayTex);
    gl.uniform1i(this.bloomCompositeU.uOriginal, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bloomPP.textures[0]);
    gl.uniform1i(this.bloomCompositeU.uBloom, 1);

    gl.uniform1f(this.bloomCompositeU.uStrength, params.bloomStrength);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  async captureFrame(
    scale: number,
    format: 'png' | 'jpeg' = 'png',
    quality = 0.95,
  ): Promise<Blob> {
    const { gl } = this;
    const w = Math.max(1, Math.floor(this.trailWidth * scale));
    const h = Math.max(1, Math.floor(this.trailHeight * scale));

    const tmpDisplayTex = this.texMgr.createFloatTexture(w, h, null, gl.CLAMP_TO_EDGE, gl.NEAREST);
    const tmpDisplayFB = this.texMgr.createFramebuffer(tmpDisplayTex);

    const tmpBloomW = Math.max(1, Math.floor(w / 2));
    const tmpBloomH = Math.max(1, Math.floor(h / 2));
    const tmpBloomTex0 = this.texMgr.createFloatTexture(tmpBloomW, tmpBloomH, null, gl.CLAMP_TO_EDGE, gl.NEAREST);
    const tmpBloomTex1 = this.texMgr.createFloatTexture(tmpBloomW, tmpBloomH, null, gl.CLAMP_TO_EDGE, gl.NEAREST);
    const tmpBloomFB0 = this.texMgr.createFramebuffer(tmpBloomTex0);
    const tmpBloomFB1 = this.texMgr.createFramebuffer(tmpBloomTex1);
    const tmpBloomPP: PingPong = {
      textures: [tmpBloomTex0, tmpBloomTex1],
      framebuffers: [tmpBloomFB0, tmpBloomFB1],
      width: tmpBloomW,
      height: tmpBloomH,
      current: 0,
    };

    const outTex = gl.createTexture();
    if (!outTex) throw new Error('Failed to create capture output texture');
    gl.bindTexture(gl.TEXTURE_2D, outTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D, null);

    const outFB = gl.createFramebuffer();
    if (!outFB) throw new Error('Failed to create capture output framebuffer');
    gl.bindFramebuffer(gl.FRAMEBUFFER, outFB);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, outTex, 0);

    gl.bindVertexArray(this.emptyVAO);
    this.renderDisplay(outFB, w, h, tmpDisplayTex, tmpDisplayFB, tmpBloomPP);

    gl.bindFramebuffer(gl.FRAMEBUFFER, outFB);
    const pixels = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(outFB);
    gl.deleteTexture(outTex);
    gl.deleteFramebuffer(tmpDisplayFB);
    gl.deleteTexture(tmpDisplayTex);
    gl.deleteFramebuffer(tmpBloomFB0);
    gl.deleteFramebuffer(tmpBloomFB1);
    gl.deleteTexture(tmpBloomTex0);
    gl.deleteTexture(tmpBloomTex1);

    const flipped = new Uint8ClampedArray(pixels.length);
    const stride = w * 4;
    for (let y = 0; y < h; y++) {
      const src = (h - 1 - y) * stride;
      const dst = y * stride;
      flipped.set(pixels.subarray(src, src + stride), dst);
    }

    const canvas2d = document.createElement('canvas');
    canvas2d.width = w;
    canvas2d.height = h;
    const ctx = canvas2d.getContext('2d');
    if (!ctx) throw new Error('Failed to get 2D context for capture encoding');
    ctx.putImageData(new ImageData(flipped, w, h), 0, 0);

    const mime = format === 'png' ? 'image/png' : 'image/jpeg';
    return new Promise<Blob>((resolve, reject) => {
      canvas2d.toBlob(
        (blob) => {
          if (!blob) reject(new Error('Failed to encode captured frame'));
          else resolve(blob);
        },
        mime,
        quality,
      );
    });
  }
}
