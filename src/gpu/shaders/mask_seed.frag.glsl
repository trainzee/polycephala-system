#version 300 es
precision highp float;

uniform sampler2D uMaskImage;
uniform float uStrength;
uniform float uInvert;

in vec2 vUv;
out vec4 outColor;

void main() {
  float img = dot(texture(uMaskImage, vUv).rgb, vec3(0.299, 0.587, 0.114));
  if (uInvert > 0.5) img = 1.0 - img;
  outColor = vec4(img * uStrength, 0.0, 0.0, 0.0);
}
