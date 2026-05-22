#version 300 es
precision highp float;

uniform sampler2D uSource;
uniform vec2 uTexelSize;
uniform vec2 uDirection;
uniform float uRadius;

in vec2 vUv;
out vec4 outColor;

const float WEIGHTS[5] = float[5](0.227027, 0.194594, 0.121622, 0.054054, 0.016216);

void main() {
  vec2 step = uDirection * uTexelSize * uRadius;
  vec3 result = texture(uSource, vUv).rgb * WEIGHTS[0];

  for (int i = 1; i < 5; i++) {
    vec2 off = step * float(i);
    result += texture(uSource, vUv + off).rgb * WEIGHTS[i];
    result += texture(uSource, vUv - off).rgb * WEIGHTS[i];
  }

  outColor = vec4(result, 1.0);
}
