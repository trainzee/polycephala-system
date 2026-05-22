#version 300 es
precision highp float;

uniform sampler2D uOriginal;
uniform sampler2D uBloom;
uniform float uStrength;

in vec2 vUv;
out vec4 outColor;

void main() {
  vec3 base = texture(uOriginal, vUv).rgb;
  vec3 glow = texture(uBloom, vUv).rgb * uStrength;

  vec3 result = vec3(1.0) - (vec3(1.0) - base) * (vec3(1.0) - clamp(glow, 0.0, 1.0));

  outColor = vec4(result, 1.0);
}
