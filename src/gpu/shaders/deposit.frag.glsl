#version 300 es
precision highp float;

uniform float uDepositAmount;
uniform float uVDepositRatio;
uniform sampler2D uSubstrateField;

in vec2 vAgentPos;
out vec4 outColor;

void main() {

  vec2 pc = gl_PointCoord * 2.0 - 1.0;
  float dist = dot(pc, pc);
  if (dist > 1.0) discard;

  float falloff = exp(-4.5 * dist);

  float gate = texture(uSubstrateField, vAgentPos).a;
  float deposit = uDepositAmount * falloff * gate;

  outColor = vec4(1.0, uVDepositRatio, 1.0, deposit);
}
