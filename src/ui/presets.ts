import type { SimParams } from '../simulation/params';

type PresetValues = Omit<
  SimParams,
  | 'brightness'
  | 'haloSize'
  | 'haloOpacity'
  | 'diffuseSteps'
  | 'bloomEnabled'
  | 'bloomStrength'
  | 'bloomThreshold'
  | 'bloomRadius'
  | 'useRD'
  | 'rdF'
  | 'rdK'
  | 'rdDu'
  | 'rdDv'
  | 'rdDt'
  | 'rdSubsteps'
  | 'rdVSeed'
  | 'rdShowDiff'
  | 'rdVDeposit'
  | 'rdPresenceDecay'
  | 'paletteName'
  | 'temporalLag'
  | 'temporalGain'
  | 'temporalHighlight'
  | 'brushActive'
  | 'brushX'
  | 'brushY'
  | 'brushRadius'
  | 'brushStrength'
  | 'brushBehaviour'
  | 'brushChannel'
  | 'brushTarget'
  | 'substrateDecay'
  | 'showSubstrate'
  | 'maskMode'
  | 'maskThreshold'
  | 'maskStrength'
  | 'maskInvert'
  | 'maskHasImage'
  | 'maskApplied'

  | 'phenotypeJitter'

  | 'inertia'

  | 'simStepsPerFrame'
>;

export const presets: Record<string, PresetValues> = {

  'Default': {
    SA: 0.39, SO: 9, RA: 0.79, SS: 1.0,
    SA_amp: 0, SA_exp: 1.0,
    SO_amp: 0, SO_exp: 1.0,
    RA_amp: 0, RA_exp: 1.0,
    SS_amp: 0, SS_exp: 1.0,
    biasForward: 0, biasLateral: 0,
    depositAmount: 0.040, decayFactor: 0.93, diffuseStrength: 0.18,
    pointSize: 1,
    lowCompression: 0.6, softness: 2.5, highSharpening: 2.0,
  },

  'Cells': {
    SA: 0.61, SO: 0, RA: 3.35, SS: 0.75,
    SA_amp: 0.0, SA_exp: 1.0,
    SO_amp: 8.5, SO_exp: 8.5,
    RA_amp: 0.0, RA_exp: 1.0,
    SS_amp: 0.06, SS_exp: 12.6,
    biasForward: 0, biasLateral: 0,
    depositAmount: 0.040, decayFactor: 0.904, diffuseStrength: 0.06,
    pointSize: 1,
    lowCompression: 0.5, softness: 3.0, highSharpening: 2.5,
  },

  'Ink': {
    SA: 0.14, SO: 28, RA: 0.38, SS: 1.6,
    SA_amp:  0.06, SA_exp: 2.0,
    SO_amp: -10.0, SO_exp: 2.0,
    RA_amp: -0.22, RA_exp: 4.0,
    SS_amp:  0.40, SS_exp: 2.0,
    biasForward: 12, biasLateral: 0,
    depositAmount: 0.025, decayFactor: 0.91, diffuseStrength: 0.08,
    pointSize: 1,
    lowCompression: 0.4, softness: 1.5, highSharpening: 4.0,
  },

  'Highways': {
    SA: 0.28, SO: 38, RA: 0.52, SS: 1.3,
    SA_amp:  0.12, SA_exp: 3.0,
    SO_amp: -14.0, SO_exp: 5.0,
    RA_amp: -0.35, RA_exp: 7.0,
    SS_amp:  0.50, SS_exp: 4.0,
    biasForward: 18, biasLateral: 0,
    depositAmount: 0.030, decayFactor: 0.94, diffuseStrength: 0.10,
    pointSize: 1,
    lowCompression: 0.5, softness: 2.0, highSharpening: 2.5,
  },

  'Tendrils': {
    SA: 0.18, SO: 18, RA: 0.40, SS: 0.9,
    SA_amp:  0.08, SA_exp: 2.5,
    SO_amp:  14.0, SO_exp: 1.8,
    RA_amp: -0.25, RA_exp: 3.0,
    SS_amp:  0.15, SS_exp: 2.0,
    biasForward: 10, biasLateral: 2,
    depositAmount: 0.030, decayFactor: 0.94, diffuseStrength: 0.10,
    pointSize: 1,
    lowCompression: 0.6, softness: 2.0, highSharpening: 2.0,
  },

  'Turbulence': {
    SA: 0.60, SO: 5, RA: 1.10, SS: 1.2,
    SA_amp:  0.35, SA_exp: 0.6,
    SO_amp: -2.0,  SO_exp: 0.8,
    RA_amp:  0.65, RA_exp: 0.5,
    SS_amp:  0.35, SS_exp: 0.7,
    biasForward: 0, biasLateral: 5,
    depositAmount: 0.050, decayFactor: 0.90, diffuseStrength: 0.38,
    pointSize: 1,
    lowCompression: 0.5, softness: 4.0, highSharpening: 1.2,
  },

  'Veins': {
    SA: 0.10, SO: 22, RA: 0.20, SS: 0.9,
    SA_amp: -0.05, SA_exp: 3.0,
    SO_amp:  20.0, SO_exp: 1.5,
    RA_amp: -0.12, RA_exp: 2.5,
    SS_amp: -0.55, SS_exp: 1.5,
    biasForward: 6, biasLateral: 0,
    depositAmount: 0.035, decayFactor: 0.96, diffuseStrength: 0.12,
    pointSize: 1,
    lowCompression: 0.5, softness: 2.5, highSharpening: 1.4,
  },

  'Neurons': {
    SA: 0.75, SO: 6, RA: 0.85, SS: 0.65,
    SA_amp: -0.55, SA_exp: 0.5,
    SO_amp:  -3.0, SO_exp: 0.6,
    RA_amp:   0.40, RA_exp: 0.6,
    SS_amp:  -0.30, SS_exp: 0.6,
    biasForward: 0, biasLateral: 0,
    depositAmount: 0.035, decayFactor: 0.90, diffuseStrength: 0.32,
    pointSize: 1,
    lowCompression: 0.9, softness: 3.5, highSharpening: 3.5,
  },

  'Spirals': {
    SA: 0.45, SO: 20, RA: 4.20, SS: 1.1,
    SA_amp: 0.0, SA_exp: 1.0,
    SO_amp: 0.0, SO_exp: 1.0,
    RA_amp: 0.0, RA_exp: 1.0,
    SS_amp: 0.0, SS_exp: 1.0,
    biasForward: 0, biasLateral: 0,
    depositAmount: 0.030, decayFactor: 0.92, diffuseStrength: 0.14,
    pointSize: 1,
    lowCompression: 0.55, softness: 2.5, highSharpening: 2.2,
  },

  'Colonies': {
    SA: 0.50, SO: 12, RA: 0.70, SS: 1.4,
    SA_amp:  0.20, SA_exp: 2.0,
    SO_amp: -5.0,  SO_exp: 3.0,
    RA_amp:  0.0,  RA_exp: 1.0,
    SS_amp: -1.30, SS_exp: 1.2,
    biasForward: 0, biasLateral: 0,
    depositAmount: 0.060, decayFactor: 0.91, diffuseStrength: 0.20,
    pointSize: 1,
    lowCompression: 0.6, softness: 2.5, highSharpening: 3.0,
  },
};
