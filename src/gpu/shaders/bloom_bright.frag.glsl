#version 300 es
precision highp float;

uniform sampler2D uSource;
uniform float uThreshold;
uniform float uSoftKnee;

in vec2 vUv;
out vec4 outColor;

void main() {
  vec3 col = texture(uSource, vUv).rgb;

  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));

  float weight = smoothstep(uThreshold - uSoftKnee, uThreshold + uSoftKnee, lum);

  outColor = vec4(col * weight, 1.0);
}
