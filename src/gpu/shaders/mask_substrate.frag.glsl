#version 300 es
precision highp float;

uniform sampler2D uMaskImage;
uniform sampler2D uSubstrate;
uniform int uMode;
uniform float uThreshold;
uniform float uStrength;
uniform float uInvert;

in vec2 vUv;
out vec4 outColor;

void main() {
  vec4 cur = texture(uSubstrate, vUv);
  float img = dot(texture(uMaskImage, vUv).rgb, vec3(0.299, 0.587, 0.114));
  if (uInvert > 0.5) img = 1.0 - img;

  vec4 result = cur;

  if (uMode == 1 || uMode == 2) {
    result.a = img > uThreshold ? 1.0 : 0.0;
  } else if (uMode == 3) {

    float k = smoothstep(uThreshold, 1.0, img);
    float blend = k * clamp(uStrength, 0.0, 1.0);
    result.r = mix(cur.r, 0.15, blend);
    result.g = mix(cur.g, 0.25, blend);
    result.a = cur.a + 1.5 * k * uStrength;
  }

  outColor = result;
}
