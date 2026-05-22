#version 300 es
precision highp float;

uniform vec2 uBrushPos;
uniform vec2 uTrailSize;
uniform float uBrushRadius;
uniform float uBrushStrength;

in vec2 vUv;
out vec4 outColor;

void main() {
  vec2 dPix = (vUv - uBrushPos) * uTrailSize;
  float r2 = dot(dPix, dPix);
  float falloff = exp(-r2 / (uBrushRadius * uBrushRadius));
  if (falloff < 0.001) discard;
  outColor = vec4(uBrushStrength * falloff, 0.0, 0.0, 0.0);
}
