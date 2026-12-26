uniform float uBreak;
uniform float uAspect;
uniform vec2 uSource;
uniform vec2 uPointer;
attribute vec3 aRandom;
attribute vec2 aCenter;
attribute vec3 aBary;
varying vec2 vUv;
varying vec3 vBary;
varying vec3 vSeed;
varying float vLight;
varying float vFall;
mat2 rotation(float a){
  return mat2(cos(a),sin(a),-sin(a),cos(a));
}
void main(){
  vSeed=aRandom;
  vBary=aBary;
  vec2 size=vec2(uAspect,1.);
  vec2 radial=(aCenter-uSource)*size;
  float distanceToImpact=length(radial);
  vec2 direction=radial/max(.01,distanceToImpact);
  float delay=min(.19,distanceToImpact*.108+aRandom.y*.07);
  float p=clamp((uBreak-delay)/(1.-delay),0.,1.);
  float t=pow(p,1.32);
  vec3 q=vec3((position.xy-aCenter)*size,0.);
  float theta=(aRandom.x-.5)*t*12.;
  float phi=(aRandom.z-.5)*t*14.;
  q.xz=rotation(theta)*q.xz;
  q.zy=rotation(phi)*q.zy;
  q.xy=rotation((aRandom.y-.5)*t*8.)*q.xy;
  vec2 blast=direction*(.23+.91*aRandom.x)*t;
  blast.y+=t*(aRandom.z*.78+.12)-3.34*t*t;
  float z=t*(aRandom.y-.28)*1.35;
  vec2 proj=(q.xy+(aCenter-.5)*size+blast)/(1.-(q.z+z)*.65);
  vec2 clipPos=proj*2./size;
  vLight=cos(theta)*cos(phi);
  vFall=p;
  vUv=position.xy+(aRandom.xy-.5)*(.011+.067*t)
    +.008*dot(direction,uPointer-.5)*direction;
  gl_Position=vec4(clipPos,-(q.z+z)*.52,1.);
}
