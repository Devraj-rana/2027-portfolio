uniform float uTime;
uniform int uForm;
uniform float uSpin;
uniform float uPulse;
varying vec3 vView;
varying vec3 vNormal;
varying vec3 vWorld;
varying vec2 vParam;
varying float vShade;

float sat(float a){ return clamp(a,0.,1.); }
float box(float a, float width, float penumbra){
  return 1.-smoothstep(width,width+penumbra,abs(a));
}
float streak(float d,float k) { return 1./(1.+k*d*d); }

// Studio reflections. Broad soft boxes and narrow strip lights have different
// falloff profiles, so the silhouette remains legible on a dark background.
vec3 studio(vec3 r, float shift){
  float x=r.x, y=r.y, z=r.z;
  vec3 silver=vec3(.82,.91,1.);
  vec3 ice=vec3(.49,.68,.94);
  vec3 warm=vec3(1.,.235,.047);
  float ceiling=smoothstep(.22,.95,y);
  vec3 env = vec3(.012,.014,.021) + vec3(.064,.086,.12)*ceiling;
  float sweep = y-x*.33+.12*z;
  env += silver * ( .24*streak(sweep-.52,13.)+.96*box(sweep-.63,.15,.075) ) * smoothstep(-.8,.6,z);
  env += vec3(.93,.96,1.) * (1.62*box(sweep-.81,.042,.023)+.45*box(sweep-.7,.10,.08)) * smoothstep(-.3,.6,-z);
  float key = x + y*.38 - z*.2;
  env += silver*(.14*streak(key+.62,30.)+1.28*box(key+.82,.05,.025)+.55*box(key+.69,.073,.22))*smoothstep(-.84,.1,y);
  env += vec3(.77,.83,1.)*.5*box(x-.8-.1*y,.084,.24)*smoothstep(.0,.7,z);
  env += ice*(.7*box(x-.78-.12*z,.022,.015)+.33*box(x-.96,.06,.12)) * smoothstep(-.6,.5,y);
  float low = y+.62+.28*x+.15*z;
  env += ice * (.46*streak(low,85.)+.65*box(low-.058,.024,.018))*smoothstep(-.93,.33,z);
  env += vec3(.57,.62,.69)*smoothstep(.55,1.,-y)*smoothstep(-1.,-.48,z);
  // Amber kickers, with a hot white core and a much wider reflected glow.
  float glow= y+.31-.53*x+.20*z + shift;
  float side=smoothstep(-.61,.24,-z);
  env += warm*(.75*streak(glow,43.)+1.28*box(glow,.042,.03))*side;
  env += vec3(1.,.55,.28)*streak(glow+.023,2900.)*side;
  float left = z+.17-y*.22;
  env += warm*(.65*streak(left,45.)+1.32*box(left,.04,.035)) * smoothstep(.26,.83,x);
  env+=vec3(.57,.23,.11)*streak(y+.87,25.)*smoothstep(.1,1.,-x);
  return env;
}

void main(){
  vec3 V=normalize(vView);
  vec3 N=normalize(vNormal);
  if(dot(V,N)<0.)N=-N;
  float facing=sat(dot(N,V));
  float rim=pow(1.-facing,2.6);
  vec3 R=reflect(-V,N);
  float ang=.15*sin(.17*uTime)+uSpin*.2;
  R.xz=mat2(cos(ang),sin(ang),-sin(ang),cos(ang))*R.xz;
  vec3 env=studio(R,0.);
  vec3 inside=refract(-V,N,.68);
  vec3 second = studio(reflect(inside,normalize(N+vec3(.38,-.23,.21))),.12);
  float shade=mix(.4,1.,vShade)*(.77+.23*smoothstep(-1.6,.95,vWorld.z));
  float axial = sin(42.*vParam.y+.93*sin(5.*vParam.x));
  vec3 col;
  if(uForm==1){
    vec3 amber = mix(vec3(.32,.026,.006),vec3(1.,.245,.022),.5+.5*sin(vWorld.y*4.+N.z*5.));
    col = amber*(.36+1.25*pow(1.-facing,1.45)) + env*vec3(1.,.64,.33)*.69+second*vec3(1.,.3,.08)*.47;
    col+=vec3(1.,.32,.04)*rim;
  } else if(uForm==2){
    vec3 film=.56+.44*cos(vec3(.2,.98,2.27)+3.4*facing+vParam.x*2.+uTime*.31);
    col = env.bgr*vec3(.75,.8,1.)*.82 + film*.36 + vec3(.33,.39,.93)*(.18+.8*rim);
    col += second*film*.32;
  } else if(uForm==3){
    vec3 interference=.62+.38*cos(5.5*vec3(.4,.1,.67)+10.*facing+2.4*vWorld.y+sin(2.*vParam.y+uTime*.4));
    col=(.25+.92*env.g)*interference+.3*env.bgr+vec3(.16,.77,.74)*rim;
  } else {
    col = env*(.88+.15*rim);
    col += second * (.064+.09*rim);
    col += vec3(.18,.24,.34)*(.10+.50*rim);
    col += vec3(.55,.71,.98)*pow(1.-facing,7.) * (.34+.32*R.y);
    col+=.008*axial*max(env.r,env.b);
  }
  col *= shade;
  col += uPulse * vec3(1.,.31,.084)*(.25+rim);
  // A soft shoulder retains the headroom in the strip-light reflections.
  col = min(col,vec3(.72))+.28*(1.-exp(-max(vec3(0.),col-.72)*3.55));
  float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*42758.5453123);
  gl_FragColor=vec4(col + (grain-.5)*.012,1.);
}
