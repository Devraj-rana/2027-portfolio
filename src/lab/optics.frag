uniform float uAspect;
uniform float uTime;
uniform float uPress;
uniform vec2 uPointer;
uniform vec2 uCrop;
uniform vec3 uWaves[12];
uniform sampler2D uTexture;
varying vec2 vUv;
vec3 sampleScene(vec2 p){
  return texture2D(uTexture,clamp((p-.5)*uCrop+.5,.001,.999)).rgb;
}
void main(){
  vec2 scale=vec2(uAspect,1.);
#ifdef LENS
  vec2 d=(vUv-uPointer)*scale;
  float radius=min(.255,.255*uAspect)*(1.+uPress*.18);
  vec2 q=d/radius;
  float dist=length(q);
  float inside=1.-smoothstep(.992,1.002,dist);
  vec2 dir=q/(dist+.00001);
  float height=sqrt(max(.0,1.-dist*dist));
  float rim=pow(min(1.,dist),9.);
  float depth=.14 + .28*rim + .08*(1.-height);
  #ifdef MAGNIFIER
    depth=.44+.15*rim+.055*(1.-height)+uPress*.11;
  #endif
  vec2 offset=d/scale*depth;
  vec2 coords=vUv-offset;
  vec2 separation=dir*(rim*.013+.0008)/scale;
  vec3 glass=vec3(sampleScene(coords+separation).r,sampleScene(coords).g,sampleScene(coords-separation).b);
  float bevel=smoothstep(.91,.995,dist);
  float angle=dot(dir,normalize(vec2(-.56,.65)));
  glass=glass*1.05+vec3(.024,.025,.04);
  glass+=rim*.08+.47*bevel*pow(abs(angle),3.);
  glass+=vec3(.9,.97,1.)*smoothstep(.966,.992,dist)*(.19+.65*abs(angle));
  glass+=vec3(.75,.88,1.)*.26*pow(clamp(dot(vec3(q,height),normalize(vec3(-.48,.72,.33))),0.,1.),65.);
  float shadow=exp(-abs(length(q+vec2(0.,.065))-1.)*11.)*.36;
  vec3 bg=sampleScene(vUv)*(1.-shadow)*.87;
  gl_FragColor=vec4(mix(bg,glass,inside),1.);
#else
  vec2 gradient=vec2(0.);
  for(int i=0;i<12;i++){
    vec3 wave=uWaves[i];
    float age=uTime-wave.z;
    if(age<0.||age>3.45)continue;
    vec2 delta=(vUv-wave.xy)*scale;
    float r=length(delta)+.00001;
    float x=r-age*.38;
    float envelope=exp(-age*1.12)*exp(-abs(x)*15.)*smoothstep(.0,.034,age);
    float s=(cos(x*91.)-.51*cos(x*56.-1.6))*envelope;
    gradient+=s*delta/r;
  }
  vec2 offset=gradient*.038/scale;
  vec3 col=sampleScene(vUv+offset);
  col.r=sampleScene(vUv+offset*1.09).r;
  col.b=sampleScene(vUv+offset*.91).b;
  float light=dot(gradient,vec2(-.55,.86));
  col+=light*.24+.17*pow(max(0.,light),2.);
  gl_FragColor=vec4(col,1.);
#endif
}
