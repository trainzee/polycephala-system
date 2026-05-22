#version 300 es
precision highp float;

uniform sampler2D uAgentState;
uniform int uAgentTexSize;
uniform float uPointSize;

out vec2 vAgentPos;

void main() {

  int ix = gl_VertexID % uAgentTexSize;
  int iy = gl_VertexID / uAgentTexSize;
  vec2 uv = (vec2(ix, iy) + 0.5) / float(uAgentTexSize);

  vec4 state = texture(uAgentState, uv);

  vec2 clipPos = state.xy * 2.0 - 1.0;

  vAgentPos = state.xy;
  gl_Position = vec4(clipPos, 0.0, 1.0);
  gl_PointSize = uPointSize;
}
