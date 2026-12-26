uniform float uTime;
uniform float uAspect;
uniform vec2 uPointer;
uniform float uPress;
varying vec2 vUv;
varying vec3 vN;
varying float vHeight;
varying vec3 vThread;

vec3 cloth(vec2 st) {
  float t=uTime*.7;
  vec2 p=(st-.5)*vec2(uAspect,1.);
  vec2 d=(st-uPointer)*vec2(uAspect,1.);
  float pull=exp(-dot(d,d)*11.);
  float fold=p.x*1.08+p.y*.47+.16*sin(p.y*3.8+t)+.065*sin(5.*p.x-1.17*t);
  fold+=d.x*pull*(.74+.6*uPress);
  float h=.067*sin(10.*fold-1.33*t);
  h+=.025*cos(19.8*fold-.44*t+1.85*sin(p.y*5.14-t));
  h+=.021*sin(24.*fold+1.56*t+.94*sin(10.*p.x+t));
  h+=.004*sin(41.*fold-t*2.56-p.y*10.);
  h+=.022*sin(8.*p.y+t+3.*p.x);
  h+=(.046+uPress*.128)*pull;
  p+=vec2(-.49*h,h*.38)+d*pull*(.085+.48*uPress);
  return vec3(p,h);
}
void main(){
  vUv=uv;
  vec3 p=cloth(uv);
  vec3 dt=cloth(uv+vec2(.0006,0.))-cloth(uv-vec2(.0006,0.));
  vec3 db=cloth(uv+vec2(0.,.0006))-cloth(uv-vec2(0.,.0006));
  vThread=normalize(dt);
  vN=normalize(cross(dt,db));
  vHeight=p.z;
  gl_Position=vec4(p.xy*2.36/vec2(uAspect,1.),-p.z*.5,1.);
}
