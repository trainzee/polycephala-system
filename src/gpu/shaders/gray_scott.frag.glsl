#version 300 es
precision highp float;

uniform sampler2D uTrailMap;
uniform vec2 uTexelSize;
uniform float uF;
uniform float uK;
uniform float uDu;
uniform float uDv;
uniform float uDt;
uniform float uPresenceDecay;

in vec2 vUv;
out vec4 outColor;

vec2 laplacian(vec2 uv) {
  vec2 dx = vec2(uTexelSize.x, 0.0);
  vec2 dy = vec2(0.0, uTexelSize.y);
  vec2 c  = clamp(texture(uTrailMap, uv).rg, 0.0, 1.0);
  vec2 n  = clamp(texture(uTrailMap, uv + dy).rg, 0.0, 1.0);
  vec2 s  = clamp(texture(uTrailMap, uv - dy).rg, 0.0, 1.0);
  vec2 e  = clamp(texture(uTrailMap, uv + dx).rg, 0.0, 1.0);
  vec2 w  = clamp(texture(uTrailMap, uv - dx).rg, 0.0, 1.0);
  vec2 ne = clamp(texture(uTrailMap, uv + dx + dy).rg, 0.0, 1.0);
  vec2 nw = clamp(texture(uTrailMap, uv - dx + dy).rg, 0.0, 1.0);
  vec2 se = clamp(texture(uTrailMap, uv + dx - dy).rg, 0.0, 1.0);
  vec2 sw = clamp(texture(uTrailMap, uv - dx - dy).rg, 0.0, 1.0);
  return -c + 0.2 * (n + s + e + w) + 0.05 * (ne + nw + se + sw);
}

void main() {
  vec2 uv = vUv;
  vec4 cur = texture(uTrailMap, uv);
  float U = clamp(cur.r, 0.0, 1.0);
  float V = clamp(cur.g, 0.0, 1.0);
  float B = clamp(cur.b, 0.0, 1.0);

  vec2 lap = laplacian(uv);
  float reaction = U * V * V;

  float fLocal = uF * B;

  float dU = uDu * lap.r - reaction + fLocal * (1.0 - U);
  float dV = uDv * lap.g + reaction - (uF + uK) * V;

  float Un = clamp(U + uDt * dU, 0.0, 1.0);
  float Vn = clamp(V + uDt * dV, 0.0, 1.0);
  float Bn = B * uPresenceDecay;

  outColor = vec4(Un, Vn, Bn, 1.0);
}
