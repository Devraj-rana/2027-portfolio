#version 300 es
precision mediump float;
in vec4 tint;
in float gleam;
out vec4 outColor;
void main(){
  if(gleam<0.){outColor=tint;return;}
  vec2 p=2.*gl_PointCoord-1.;
  float r=dot(p,p);
  float a=max(0.,1.-r);
  if(gleam>0.){
    float ray=pow(1.-min(abs(p.x),abs(p.y)),18.)*a;
    a=mix(a,a*.22+ray*.95+exp(-r*21.),gleam);
  }
  outColor=vec4(tint.rgb,a*tint.a);
}
