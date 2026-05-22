#version 300 es
precision highp float;

uniform sampler2D uSubstrate;
uniform vec2 uBrushPos;
uniform vec2 uTrailSize;
uniform float uBrushRadius;
uniform float uBrushTarget;
uniform int uBrushChannel;

in vec2 vUv;
out vec4 outColor;

void main() {
  vec4 cur = texture(uSubstrate, vUv);

  vec2 dPix = (vUv - uBrushPos) * uTrailSize;
  float r2 = dot(dPix, dPix);
  float falloff = exp(-r2 / (uBrushRadius * uBrushRadius));

  vec4 channelMask = vec4(
    uBrushChannel == 0 ? 1.0 : 0.0,
    uBrushChannel == 1 ? 1.0 : 0.0,
    uBrushChannel == 2 ? 1.0 : 0.0,
    uBrushChannel == 3 ? 1.0 : 0.0
  );

  outColor = mix(cur, vec4(uBrushTarget), falloff * channelMask);
}
