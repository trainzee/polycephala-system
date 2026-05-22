#version 300 es
precision highp float;

uniform sampler2D uAgentState;
uniform sampler2D uAgentVel;
uniform sampler2D uTrailMap;
uniform sampler2D uSubstrateField;
uniform vec2 uTrailSize;
uniform float uSA;
uniform float uSO;
uniform float uRA;
uniform float uSS;
uniform float uTime;
uniform float uSA_amp;
uniform float uSA_exp;
uniform float uSO_amp;
uniform float uSO_exp;
uniform float uRA_amp;
uniform float uRA_exp;
uniform float uSS_amp;
uniform float uSS_exp;
uniform float uBiasForward;
uniform float uBiasLateral;
uniform float uSenseG;
uniform float uPhenotypeJitter;
uniform float uInertia;

in vec2 vUv;

layout(location = 0) out vec4 outState;
layout(location = 1) out vec4 outVelocity;

float sense(vec2 pos, float angle, float sensorAngle, float so) {
  float a = angle + sensorAngle;

  vec2 sensorPos = pos + vec2(cos(a), sin(a)) * so / uTrailSize;
  sensorPos = fract(sensorPos);

  vec2 trail = texture(uTrailMap, sensorPos).rg;
  return mix(trail.r, trail.g, uSenseG);
}

void main() {
  vec4 state = texture(uAgentState, vUv);
  float x = state.r;
  float y = state.g;
  float angle = state.b;
  float lifetime = state.a;

  const float REINIT_STEP = 0.001;
  float nextLifetime = fract(lifetime + REINIT_STEP);
  if (nextLifetime < lifetime) {

    float rng1 = fract(sin(dot(vUv * (uTime + 3.7), vec2(127.1, 311.7))) * 43758.5453);
    float rng2 = fract(sin(dot(vUv * (uTime + 7.3), vec2(269.5, 183.3))) * 43758.5453);
    float rng3 = fract(sin(dot(vUv * (uTime + 1.1), vec2(419.2, 371.9))) * 43758.5453);
    x = rng1;
    y = rng2;
    angle = rng3 * 6.2831853;
    outState = vec4(x, y, angle, nextLifetime);
    outVelocity = vec4(0.0);
    return;
  }

  vec2 dir = vec2(cos(angle), sin(angle));
  vec2 perp = vec2(-dir.y, dir.x);
  vec2 biasedPos = fract(vec2(x, y) + (dir * uBiasForward + perp * uBiasLateral) / uTrailSize);
  vec2 biasedTrail = texture(uTrailMap, biasedPos).rg;
  float localTrail = clamp(mix(biasedTrail.r, biasedTrail.g, uSenseG), 1e-6, 1.0);

  float sa = uSA + uSA_amp * pow(localTrail, uSA_exp);
  float so = uSO + uSO_amp * pow(localTrail, uSO_exp);
  float ra = uRA + uRA_amp * pow(localTrail, uRA_exp);
  float ss = uSS + uSS_amp * pow(localTrail, uSS_exp);

  if (uPhenotypeJitter > 0.0) {
    float jSA = fract(sin(dot(vUv, vec2(127.1, 311.7))) * 43758.5453) - 0.5;
    float jRA = fract(sin(dot(vUv, vec2(269.5, 183.3))) * 43758.5453) - 0.5;
    float jSS = fract(sin(dot(vUv, vec2(419.2, 371.9))) * 43758.5453) - 0.5;
    sa += jSA * uPhenotypeJitter * 0.6 * abs(sa + 0.2);
    ra += jRA * uPhenotypeJitter * 0.6 * abs(ra + 0.2);
    ss *= 1.0 + jSS * uPhenotypeJitter * 0.6;
  }

  vec4 sub = texture(uSubstrateField, vec2(x, y));
  ss *= sub.r;
  so *= sub.g;
  ra *= sub.b;

  float sL = sense(vec2(x, y), angle,  sa, so);
  float sC = sense(vec2(x, y), angle,  0.0, so);
  float sR = sense(vec2(x, y), angle, -sa, so);

  float noise = fract(sin(dot(vUv * (uTime + 1.0), vec2(12.9898, 78.233))) * 43758.5453);
  float jitter = (noise - 0.5) * 0.15 * ra;

  if (sC >= sL && sC >= sR) {
    angle += jitter;
  } else if (sL > sR) {
    angle += ra + jitter;
  } else if (sR > sL) {
    angle -= ra + jitter;
  } else {

    angle += ra * sign(noise - 0.5);
  }

  vec2 prevVel = texture(uAgentVel, vUv).xy;
  vec2 heading = vec2(cos(angle), sin(angle));
  float responsiveness = mix(1.0, 0.05, uInertia);
  vec2 newVel = mix(prevVel, heading, responsiveness);

  vec2 inertiaStep = newVel * ss / uTrailSize;
  vec2 classicStep = heading * ss / uTrailSize;

  vec2 step = mix(classicStep, inertiaStep, uInertia);

  x = fract(x + step.x);
  y = fract(y + step.y);

  outState = vec4(x, y, angle, nextLifetime);

  outVelocity = vec4(uInertia > 0.0 ? newVel : vec2(0.0), 0.0, 0.0);
}
