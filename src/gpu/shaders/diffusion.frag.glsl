#version 300 es
precision highp float;

uniform sampler2D uTrailMap;
uniform vec2 uTexelSize;
uniform float uDecayFactor;
uniform float uDiffuseStrength;
uniform float uTemporalLag;

in vec2 vUv;
out vec4 outColor;

void main() {

  vec4 sum = vec4(0.0);
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      sum += texture(uTrailMap, vUv + vec2(float(dx), float(dy)) * uTexelSize);
    }
  }
  vec4 blurred = sum / 9.0;

  vec4 original = texture(uTrailMap, vUv);
  vec4 diffused = mix(original, blurred, uDiffuseStrength);

  float r_new = min(diffused.r * uDecayFactor, 50.0);
  float g_new = mix(original.g, r_new, uTemporalLag);
  outColor = vec4(r_new, g_new, 0.0, 1.0);
}
