// An oriented cross-section carried round a moving curve. All coordinates are radians.
uniform float uTime;
uniform float uScroll;
uniform int uForm;
varying vec3 vView;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec2 vParam;
varying float vShade;

const float PI = 3.14159265359;
const float TAU = PI * 2.;
mat2 turn(float t) { float c=cos(t),s=sin(t); return mat2(c,s,-s,c); }

vec3 strand(float t, float clock) {
  float flex = .14 * sin(clock * .42);
  vec3 p = vec3(sin(t) + 1.92*sin(2.*t), cos(t)-1.92*cos(2.*t), -1.38*sin(3.*t+flex)) * .63;
  p.xy *= 1. + .085 * sin(t + clock*.32);
  p.x += .12*cos(t * 3. + clock * .4);
  return p;
}

vec3 liquid(float t, float v, float clock) {
  vec3 p = strand(t,clock);
  vec3 T = normalize(strand(t+.002,clock)-strand(t-.002,clock));
  vec3 B = normalize(cross(T,vec3(0.,0.,1.)));
  vec3 N = cross(B,T);
  float twist = t*1.5+.65*sin(3.*t+clock*.33)+.16*clock;
  float ripple = cos(8.*v+sin(t*4.+clock));
  float groove = .015 * cos(4.*v + .6*sin(t*2.+clock)) + .011*ripple;
  float thick = .54 + .10 * sin(3.*t+.47*clock) + .064*cos(5.*t-clock*.32);
  vec2 ellipse = vec2(cos(v)*1.28,sin(v)*.80) * (thick+groove);
  ellipse = turn(twist)*ellipse;
  return (p + B*ellipse.x + N*ellipse.y);
}

vec3 bloom(float t, float v, float clock) {
  float a=t+.10*sin(v*3.+clock*.42);
  float r=1.11+.32*cos(a*5.+clock*.37);
  float petals = .64 + .18*sin(3.*t+clock*.45) + .045 * sin(30.*t + v * 3.);
  vec3 p=vec3((r+petals*cos(v))*vec2(cos(a),sin(a)),petals*sin(v)+.54*cos(a*3.+clock*.4));
  p.xy = turn(.51*p.z + clock*.1)*p.xy;
  return p;
}

vec3 phase(float t, float v, float clock) {
  float frame = floor(t/TAU*16.+.00001);
  // Sixteen oblique hoops. Each hoop has its own closed parameter chart.
  float a=frame*TAU/16.;
  float b = (t*16. - frame*TAU);
  float radius = .071;
  vec3 p = vec3(1.08+(radius*cos(v)+.88)*cos(b), radius*sin(v), (1.46+radius*cos(v))*sin(b));
  p.yz = turn(.47+.35*sin(a*2. + clock*.6))*p.yz;
  p.xy = turn(a+.52*p.z)*p.xy;
  return p;
}

// Clifford torus on the unit 3-sphere, rotating in two independent 4D planes.
// Stereographic projection produces the openings visible through the folds.
vec3 hyper(float t, float v, float clock) {
  float beta = .56+.105*sin(3.*t-2.*v+clock*.35)+.008 * cos(16.*v);
  vec4 q=vec4(cos(t)*cos(beta),sin(t)*cos(beta),cos(v)*sin(beta),sin(v)*sin(beta));
  q.xw=turn(.46*sin(clock*.5)+.1)*q.xw;
  q.yz=turn(.77+.68*cos(clock*.31))*q.yz;
  return 1.62*q.xyz/(1.13-q.w*.76);
}

vec3 shape(float t, float v) {
  float clock = uTime + 3.*uScroll;
  if(uForm==1) return bloom(t,v,clock);
  if(uForm==2) return phase(t,v,clock);
  if(uForm==3) return hyper(t,v,clock);
  return liquid(t,v,clock);
}

void main(){
  float t = uv.x*TAU;
  float v = uv.y*TAU;
  // Keep finite differences on the correct side of each disconnected hoop seam.
  if(uForm==2) t+=position.z*.0004;
  vec3 p=shape(t,v);
  float e=uForm==2 ? .00017 : .001;
  vec3 tangent=shape(t+e,v)-shape(t-e,v);
  vec3 binormal=shape(t,v+.001)-shape(t,v-.001);
  vec3 normalObject = normalize(cross(tangent,binormal));
  vNormal = normalMatrix * normalObject;
  vParam = vec2(t,v);
  vWorld = p;
  vShade = smoothstep(.1,1.9,length(p));
  vec4 mv = modelViewMatrix * vec4(p,1.);
  vView = -mv.xyz;
  gl_Position = projectionMatrix*mv;
}
