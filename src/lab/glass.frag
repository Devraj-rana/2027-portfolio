uniform sampler2D uTexture;
uniform vec2 uCrop;
varying vec2 vUv;
varying vec3 vBary;
varying vec3 vSeed;
varying float vLight;
varying float vFall;
void main(){
  vec3 smoothEdge=smoothstep(vec3(.0),max(fwidth(vBary)*1.22,vec3(.0001)),vBary);
  float rim=1.-min(smoothEdge.x,min(smoothEdge.y,smoothEdge.z));
  vec2 coord=(vUv-.5)*uCrop+.5;
  float dispersion=(.0005+.005*vFall)*vSeed.x+.002*rim;
  vec3 col=texture2D(uTexture,coord).rgb;
  col.r=texture2D(uTexture,coord+vec2(dispersion,0.)).r;
  col.b=texture2D(uTexture,coord-vec2(dispersion,0.)).b;
  float sheen=pow(clamp(1.-abs(vLight-.5)*2.,0.,1.),3.);
  col=col*(.93+.12*vSeed.z)*(.45+.55*abs(vLight))+sheen*vec3(.8,.91,1.);
  col+=rim*(.046+.56*vSeed.y*vSeed.y)*vec3(.87,.93,1.);
  col+=pow(vSeed.x,4.)*smoothstep(.1,.85,vUv.y)*.15;
  gl_FragColor=vec4(col,1.);
}
