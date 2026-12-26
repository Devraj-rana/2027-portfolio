uniform sampler2D uTexture;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vThread;
varying float vHeight;
float sat(float n){return clamp(n,0.,1.);}
void main(){
  vec3 N=normalize(vN);
  vec3 T=normalize(vThread);
  vec3 H=normalize(vec3(-.58,.72,1.));
  float l=pow(sat(dot(normalize(vec3(-.65,.93,.68)),N)),1.4);
  float fade=smoothstep(-.129,.095,vHeight);
  float spec=pow(sat(dot(N,H)),9.);
  float shine=pow(sat(1.-pow(abs(dot(T,H)),2.)),6.)*sat(N.z);
  float edge=pow(sat(dot(N,normalize(vec3(.7,-.3,1.)))),12.);
  vec3 dark=vec3(.067,.005,.035);
  vec3 ruby=vec3(.94,.078,.022);
  vec3 col=mix(dark,ruby,sat(.16+l*.68+fade*.26));
  col+=spec*vec3(.52,.31,.26)+shine*vec3(.18,.092,.07)+edge*vec3(.41,.13,.16);
  col*=.63+.42*fade;
  float print=texture2D(uTexture,vUv).r;
  col=mix(col,vec3(.96,.81,.71)*(.48+.34*l+.32*fade+.15*shine),print);
  float thread=sin(vUv.x*1130.)*cos(vUv.y*1210.);
  col+=thread*.019;
  gl_FragColor=vec4(col,1.);
}
