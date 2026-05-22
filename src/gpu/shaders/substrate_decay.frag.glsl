#version 300 es
precision highp float;

uniform sampler2D uSubstrate;
uniform float uDecayRate;

in vec2 vUv;
out vec4 outColor;

void main() {
  vec4 cur = texture(uSubstrate, vUv);
  outColor = mix(cur, vec4(1.0), uDecayRate);
}
