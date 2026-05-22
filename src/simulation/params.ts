export interface ParamBounds {
  min: number;
  max: number;
  step: number;
}

export type NumericParam = {
  [K in keyof SimParams]: SimParams[K] extends number ? K : never;
}[keyof SimParams];

export interface SimParams {
  SA: number;
  SO: number;
  RA: number;
  SS: number;
  SA_amp: number;
  SA_exp: number;
  SO_amp: number;
  SO_exp: number;
  RA_amp: number;
  RA_exp: number;
  SS_amp: number;
  SS_exp: number;
  biasForward: number;
  biasLateral: number;

  phenotypeJitter: number;

  inertia: number;

  simStepsPerFrame: number;
  depositAmount: number;
  decayFactor: number;
  diffuseStrength: number;
  pointSize: number;
  brightness: number;
  lowCompression: number;
  softness: number;
  highSharpening: number;
  haloSize: number;
  haloOpacity: number;
  diffuseSteps: number;
  bloomEnabled: boolean;
  bloomStrength: number;
  bloomThreshold: number;
  bloomRadius: number;

  useRD: boolean;
  rdF: number;
  rdK: number;
  rdDu: number;
  rdDv: number;
  rdDt: number;
  rdSubsteps: number;
  rdVSeed: number;
  rdShowDiff: boolean;
  rdVDeposit: number;
  rdPresenceDecay: number;

  paletteName: string;

  temporalLag: number;
  temporalGain: number;
  temporalHighlight: number;

  brushActive: boolean;
  brushX: number;
  brushY: number;
  brushRadius: number;
  brushStrength: number;
  brushBehaviour: boolean;
  brushChannel: number;
  brushTarget: number;
  substrateDecay: number;
  showSubstrate: boolean;

  maskMode: number;
  maskThreshold: number;
  maskStrength: number;
  maskInvert: boolean;
  maskHasImage: boolean;
  maskApplied: boolean;
}

export const paramBounds: Record<NumericParam, ParamBounds> = {
  SA:              { min: 0.0,  max: 6.28,     step: 0.005 },
  SO:              { min: 0.0,   max: 250.0,    step: 1.0   },
  RA:              { min: 0.0,   max: 6.28,     step: 0.01  },
  SS:              { min: 0.0,   max: 60.0,     step: 0.05  },

  SA_amp:          { min: 0.0, max: 10.0,      step: 0.005 },
  SA_exp:          { min: 0.0, max: 10.0,     step: 0.1   },
  SO_amp:          { min: 0.0, max: 250.0,    step: 1.0   },
  SO_exp:          { min: 0.0,   max: 10.0,     step: 0.1   },
  RA_amp:          { min: 0.0, max: 10.0,      step: 0.01  },
  RA_exp:          { min: 0.0, max: 10.0,     step: 0.1   },
  SS_amp:          { min: 0.0, max: 50.0,     step: 0.1   },
  SS_exp:          { min: 0.0, max: 10.0,     step: 0.1   },

  biasForward:     { min: -40.0, max: 40.0,     step: 0.5   },
  biasLateral:     { min: -40.0, max: 40.0,     step: 0.5   },
  phenotypeJitter: { min: 0.0,   max: 1.0,      step: 0.01  },
  inertia:         { min: 0.0,   max: 1.0,      step: 0.01  },
  simStepsPerFrame:{ min: 1,     max: 6,        step: 1     },

  depositAmount:   { min: 0.001, max: 0.30,    step: 0.001 },
  decayFactor:     { min: 0.80,  max: 1.0,      step: 0.005 },
  diffuseStrength: { min: 0.0,   max: 1.0,      step: 0.01  },
  pointSize:       { min: 1.0,   max: 20.0,     step: 0.5   },
  brightness:      { min: 0.1,   max: 10.0,     step: 0.1   },
  lowCompression:  { min: 0.1,   max: 2.0,      step: 0.05  },
  softness:        { min: 0.5,   max: 15.0,     step: 0.1   },
  highSharpening:  { min: 0.5,   max: 10.0,     step: 0.1   },

  haloSize:        { min: 0,     max: 80.0,     step: 0.5   },
  haloOpacity:     { min: 0,     max: 3.0,      step: 0.05  },
  diffuseSteps:    { min: 1,     max: 4,        step: 1     },

  bloomStrength:   { min: 0.0,   max: 2.0,      step: 0.05  },
  bloomThreshold:  { min: 0.0,   max: 1.0,      step: 0.01  },
  bloomRadius:     { min: 0.5,   max: 4.0,      step: 0.1   },

  temporalLag:       { min: 0.0,   max: 1.0,      step: 0.01  },
  temporalGain:      { min: 1.0,   max: 500.0,    step: 1.0   },
  temporalHighlight: { min: 0.0,   max: 1.0,      step: 0.01  },

  brushX:            { min: 0.0,   max: 1.0,      step: 0.001 },
  brushY:            { min: 0.0,   max: 1.0,      step: 0.001 },
  brushRadius:       { min: 5.0,   max: 300.0,    step: 1.0   },
  brushStrength:     { min: 0.0,   max: 5.0,      step: 0.05  },
  brushChannel:      { min: 0,     max: 3,        step: 1     },

  brushTarget:       { min: 0.0,   max: 4.0,      step: 0.05  },

  substrateDecay:    { min: 0.0,   max: 0.05,     step: 0.001 },

  maskMode:          { min: 0,     max: 3,        step: 1     },
  maskThreshold:     { min: 0.0,   max: 1.0,      step: 0.01  },
  maskStrength:      { min: 0.0,   max: 5.0,      step: 0.05  },

  rdF:             { min: 0.010, max: 0.080,    step: 0.001 },
  rdK:             { min: 0.040, max: 0.075,    step: 0.001 },
  rdDu:            { min: 0.5,   max: 1.5,      step: 0.01  },
  rdDv:            { min: 0.2,   max: 0.8,      step: 0.01  },
  rdDt:            { min: 0.2,   max: 1.0,      step: 0.05  },
  rdSubsteps:      { min: 1,     max: 4,        step: 1     },
  rdVSeed:         { min: 0.0,   max: 0.25,     step: 0.005 },
  rdVDeposit:      { min: 0.0,   max: 1.0,      step: 0.01  },
  rdPresenceDecay: { min: 0.90,  max: 1.00,     step: 0.005 },
};

const RANDOMIZE_RANGES: Partial<Record<keyof SimParams, { min: number; max: number }>> = {
  SA:              { min: 0.05,  max: 0.50  },
  SO:              { min: 5.0,   max: 80.0  },
  RA:              { min: 0.10,  max: 1.00  },
  SS:              { min: 0.5,   max: 6.0   },
  SA_amp:          { min: -0.6,  max: 0.6   },
  SA_exp:          { min: 0.3,   max: 8.0   },

  SO_amp:          { min: -100.0, max: 100.0 },
  SO_exp:          { min: 0.3,   max: 8.0   },
  RA_amp:          { min: -1.0,  max: 1.0   },
  RA_exp:          { min: 0.3,   max: 8.0   },
  SS_amp:          { min: -20.0, max: 20.0  },
  SS_exp:          { min: 0.3,   max: 8.0   },
  biasForward:     { min: -20.0, max: 20.0  },
  biasLateral:     { min: -10.0, max: 10.0  },
  depositAmount:   { min: 0.015, max: 0.10  },
  decayFactor:     { min: 0.88,  max: 0.97  },
  diffuseStrength: { min: 0.05,  max: 0.50  },
  pointSize:       { min: 1.0,   max: 3.0   },
};

export function randomizeParams(): void {

  for (const key of Object.keys(RANDOMIZE_RANGES) as NumericParam[]) {
    const range = RANDOMIZE_RANGES[key]!;
    const step = paramBounds[key].step;
    const raw = range.min + Math.random() * (range.max - range.min);
    params[key] = Math.round(raw / step) * step;
  }
}

export const params: SimParams = {

  SA: 0.65,
  SO: 78.0,
  RA: 0.60,
  SS: 16.5,

  SA_amp: 2.3,  SA_exp: 1.2,
  SO_amp: 130.0, SO_exp: 2.0,
  RA_amp: 6.4, RA_exp: 3.5,
  SS_amp: 45.0, SS_exp: 1.5,

  biasForward: 0.0,
  biasLateral: 0.0,

  phenotypeJitter: 0.0,

  inertia: 0.2,

  simStepsPerFrame: 1,

  depositAmount: 0.040,
  decayFactor: 0.95,
  diffuseStrength: 0.22,
  pointSize: 1.0,
  haloSize: 0.0,
  haloOpacity: 0.0,
  diffuseSteps: 1,
  brightness: 2.0,

  lowCompression: 0.6,
  softness: 2.5,
  highSharpening: 2.0,

  bloomEnabled: true,
  bloomStrength: 0.6,
  bloomThreshold: 0.5,
  bloomRadius: 2.5,

  useRD: false,
  rdF: 0.054,
  rdK: 0.062,
  rdDu: 1.0,
  rdDv: 0.5,
  rdDt: 1.0,
  rdSubsteps: 2,
  rdVSeed: 0.0,
  rdShowDiff: false,

  rdVDeposit: 0.5,

  rdPresenceDecay: 0.985,

  paletteName: 'mono',

  temporalLag: 0.10,
  temporalGain: 50.0,
  temporalHighlight: 0.25,

  brushActive: false,
  brushX: 0.5,
  brushY: 0.5,
  brushRadius: 50.0,
  brushStrength: 0.20,
  brushBehaviour: false,
  brushChannel: 0,
  brushTarget: 2.0,
  substrateDecay: 0.0,
  showSubstrate: false,

  maskMode: 3,
  maskThreshold: 0.3,
  maskStrength: 1.5,
  maskInvert: false,
  maskHasImage: false,
  maskApplied: false,
};
