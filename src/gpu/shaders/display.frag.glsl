#version 300 es
precision highp float;

#define MAX_PALETTE_STOPS 8

uniform sampler2D uTrailMap;
uniform sampler2D uSubstrateField;
uniform float uBrightness;
uniform float uLowCompression;
uniform float uSoftness;
uniform float uHighSharpening;
uniform float uShowDiff;
uniform vec3 uPaletteStops[MAX_PALETTE_STOPS];
uniform int uPaletteCount;
uniform float uTemporalGain;
uniform float uTemporalHighlight;
uniform float uShowSubstrate;

in vec2 vUv;
out vec4 outColor;

vec3 sampleGradient(float t) {
  t = clamp(t, 0.0, 1.0);
  float scaled = t * float(uPaletteCount - 1);
  int i = int(floor(scaled));
  int j = min(i + 1, uPaletteCount - 1);
  return mix(uPaletteStops[i], uPaletteStops[j], fract(scaled));
}

void main() {
  vec2 uv2 = texture(uTrailMap, vUv).rg;

  float v = mix(uv2.r, max(uv2.r - uv2.g, 0.0), uShowDiff);

  float t = clamp(max(v * uBrightness, 0.0), 0.0, 100.0);
  float lowComp = clamp(pow(t, uLowCompression), 0.0, 100.0);
  float soft = clamp(tanh(uSoftness * lowComp), 0.0, 0.9999);
  float mapped = clamp(pow(soft, uHighSharpening), 0.0, 1.0);

  vec3 base = sampleGradient(mapped);

  float diff = clamp(max(uv2.r - uv2.g, 0.0), 0.0, 100.0);
  float highlight = clamp(tanh(diff * uTemporalGain), 0.0, 1.0) * uTemporalHighlight;
  highlight = clamp(highlight, 0.0, 1.0);
  vec3 final = mix(base, vec3(1.0), highlight);

  if (uShowSubstrate > 0.5) {
    vec4 sub = texture(uSubstrateField, vUv);
    vec4 dev = abs(sub - vec4(1.0));
    vec3 overlay = dev.r * vec3(1.0, 0.4, 0.0)
                 + dev.g * vec3(0.0, 1.0, 0.3)
                 + dev.b * vec3(0.3, 0.5, 1.0)
                 + dev.a * vec3(1.0, 0.0, 0.8);
    overlay = clamp(overlay, 0.0, 1.0);
    float strength = clamp(length(dev), 0.0, 1.0);
    final = mix(final, overlay, 0.5 * strength);
  }

  outColor = vec4(final, 1.0);
}
