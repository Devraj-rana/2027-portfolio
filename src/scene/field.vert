#version 300 es
precision highp float;
layout(location=0) in vec4 seed;
layout(location=1) in vec2 glyph;
layout(location=2) in vec2 logo;
uniform int layer,src,dst,cols,rows;
uniform float aspect,dpr,clock,progress,blend,fly,compact,opening,light,viewHeight;
uniform vec2 aim;
uniform vec3 wakes[6];
uniform vec3 impact;
out vec4 tint;
out float gleam;
const float tau=6.28318530718;
const vec3 blue=vec3(.24,.69,1.);
const vec3 white=vec3(.88,.97,1.);
const vec3 gold=vec3(1.,.55,.22);
const vec3 aqua=vec3(.16,1.,.93);
mat2 rot(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
// The last sculpture uses the same particles as the type and project monogram.
vec3 planetTint=white;
float planetLight=1.,planetSize=1.;
vec3 sculpture(int kind,float t){
  float a=tau*seed.x,b=tau*seed.y;
  float g=seed.z+seed.w-1.;
  if(kind==0){
    float scale=mix(min(1.54*aspect,3.32),1.66*aspect,compact);
    vec3 v=vec3(glyph*scale,.076*g);
    v.x+=.006*sin(3.*t+v.y*29.+seed.z*4.);
    v.y+=mix(.125,.14,compact)+.005*cos(v.x*6.+t*.83);
    v.xz=rot(aim.x*.064)*v.xz;
    v.yz=rot(aim.y*.092)*v.yz;
    return v;
  }
  if(kind<=3){
    vec3 q;
    if(kind==1){
      // Interlaced trefoil formed by a family of parallel 3D curves.
      float ring=floor(seed.y*64.)/64.*tau;
      float r=.65+.27*cos(3.*a+t*.3);
      vec3 core=vec3(r*cos(2.*a),r*sin(2.*a),.4*sin(3.*a+t*.3));
      float wire=.128+g*.052;
      q=core+wire*vec3(cos(ring)*cos(2.*a),cos(ring)*sin(2.*a),sin(ring));
      q.xy=rot(.26+t*.22)*q.xy;
      q.yz=rot(.54+aim.y*.4)*q.yz;
    }else if(kind==2){
      float strand=floor(seed.z*6.);
      float y=2.*seed.x-1.;
      float angle=y*4.6+t*.7+strand*tau/6.;
      float r=.48+.14*sin(y*4.+t)+.07*sin(8.*b);
      q=vec3(r*cos(angle),y,r*sin(angle));
      if(seed.w<.34)q.xz*=seed.y;
      q.xy=rot(-.55+.21*cos(t*.5))*q.xy;
    }else{
      float y=seed.z*2.-1.;
      q=vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y))*.64;
      q*=1.+.034*sin(b+t)+.024*cos(y*35.+2.*t);
      if(seed.y>.58){
        float rr=.82+.33*pow(seed.w,2.)+.04*sin(a*5.+t);
        q=vec3(cos(a)*rr,.03*g,sin(a)*rr);
      }
      q.yz=rot(.43+aim.y*.21)*q.yz;
      q.xy=rot(.27+.21*sin(t*.36))*q.xy;
    }
    q.xz=rot(.54*sin(.58*t)+aim.x*.65)*q.xz;
    // Reserve room below the chapter controls, including short landscape screens.
    float tall=smoothstep(600.,800.,viewHeight);
    float wideScale=min(.59,aspect*.37)*mix(.82,1.,smoothstep(360.,540.,viewHeight));
    float phoneScale=min(.223+.058*tall,aspect*.49);
    q*=mix(wideScale,phoneScale,compact);
    q.xy+=mix(vec2(aspect*.43,.015),vec2(0.,.204+.059*tall),compact);
    return q;
  }
  if(kind==4){
    float scale=mix(min(aspect*.555,1.12),min(aspect*.74,.74),compact);
    vec3 q=vec3(logo.xy*scale,g*mix(.112,.047,compact));
    // An inclined orbit passes alternately in front of and behind the initials.
    if(seed.y>.88){
      float ring=step(.946,seed.y);
      float orbit=a+t*(.64+ring*.18);
      float radius=(.636+.013*ring+.008*g)*scale;
      q=vec3(cos(orbit)*radius,.002*g,sin(orbit)*radius);
      q.yz=rot(.36+.12*sin(t*.6)+.17*ring)*q.yz;
      q.xy=rot(-.57+.11*sin(.47*t))*q.xy;
    }
    q.xz=rot(sin(.76*t)*.31+aim.x*.32)*q.xz;
    q.xy=rot(.043*cos(t*.68))*q.xy;
    q.yz=rot(.15*sin(t*.71)+aim.y*.23)*q.yz;
    q.y+=.037*sin(t*1.3)+compact*.38;
    return q;
  }
  float radius=mix(min(.366,aspect*.222),min(.208,aspect*.398),compact);
  vec2 center=mix(vec2(.477*aspect,.158),vec2(0.,.418-.037*(1.-smoothstep(590.,760.,viewHeight))),compact);
  float pitch=.28+.058*sin(t*.39)+aim.y*.14;
  float tilt=-.34+.059*cos(t*.28)+aim.x*.12;
  vec3 sun=normalize(vec3(-.68,.56,-.23));
  vec3 q;
  if(seed.z<.59){
    // Solid latitude bands with a thin, backlit atmosphere.
    float lon=a+t*.12;
    float lat=2.*seed.y-1.;
    float band=lat+.022*sin(lon*4.+lat*7.)+.011*cos(lon*3.-.14*t);
    float stripe=.36+.26*cos(band*39.)+.18*sin(band*137.)+.13*cos(band*84.);
    float r=sqrt(1.-lat*lat);
    q=vec3(r*cos(lon),lat,r*sin(lon));
    q.yz=rot(pitch)*q.yz;
    q.xy=rot(tilt)*q.xy;
    float lit=clamp(dot(q,sun)+.14,0.,1.);
    float rim=pow(1.-abs(q.z),2.6);
    planetTint=mix(vec3(.10,.42,.98),white,lit*.87+rim*.33);
    planetLight=(.12+.85*lit+.84*rim)*(.32+.88*stripe+.28*seed.w);
    planetLight*=smoothstep(-.12,.03,q.z);
    q*=1.+.006*g;
    planetSize=.98;
  }else{
    float u=seed.y;
    float rad=1.18+.82*u;
    if(u>.72)rad+=.082;
    if(u<.12)rad-=.06;
    float phi=a+t*.23/pow(rad,1.5);
    q=vec3(rad*cos(phi),g*.023,rad*sin(phi));
    q.yz=rot(pitch)*q.yz;
    q.xy=rot(tilt)*q.xy;
    float sparkle=pow(.5+.5*cos(9.*phi+3.*u-t),9.);
    float dust=.54+.24*cos(127.*u)+.17*sin(39.*u)+.12*sin(214.*u);
    float shadow=smoothstep(.78,1.24,length(q-sun*min(0.,dot(q,sun))));
    planetTint=mix(mix(blue,white,.62),vec3(1.,.59,.25),smoothstep(.43,.92,u));
    planetLight=(dust+.26*sparkle)*(.42+.58*shadow);
    if(q.z<0.)planetLight*=smoothstep(.96,1.03,length(q.xy));
    planetSize=.85+.42*sparkle;
    if(seed.z>.983){q*=1.+.16*seed.w;planetSize*=1.75;}
  }
  q*=radius;
  // Compensate for projection so rotation stays centered on the planet.
  q.xy+=center*(1.-q.z/3.15);
  return q;
}
void main(){
  float t=clock;
  float level=mix(float(src),float(dst),blend);
  float intro=1.-smoothstep(0.,1.,level);
  float gallery=1.-smoothstep(0.,1.,abs(level-4.));
  float exitScene=smoothstep(4.,5.,level);
  vec3 v;
  vec3 col=white;
  float alpha=.8,diameter=1.6,ps=1.;
  gleam=0.;
  if(layer==0){
    float z=fract(seed.z+t*.009+progress*.36);
    v=vec3((seed.xy*2.-1.)*vec2(aspect,1.)*(1.12+.26*z),z);
    v.xy+=aim*vec2(.064,.047)*(.5+z);
    v.xy*=1.+.26*fly;
    alpha=(.19+.51*sin(z*3.14))*(.59+.41*sin(seed.w*100.+t*(.6+seed.x)));
    alpha*=smoothstep(0.,.1,z)*(1.-smoothstep(.83,1.,z));
    diameter=(.8+1.5*seed.w*seed.w+9.*pow(seed.w,52.))*(.55+.96*z);
    gleam=smoothstep(7.,10.,diameter);
    col=mix(vec3(.42,.67,.95),white,seed.w);
  }else if(layer==1){
    // Perspective grid of rolling, rippling points.
    int column=gl_VertexID%cols;
    float x=float(column)/float(cols-1)*2.-1.;
    float depth=fract((float(gl_VertexID/cols)+.5)/float(rows)+.034*t+.74*progress);
    float k=pow(depth,2.5);
    float radius=(.58+1.78*k);
    float angle=level*1.42;
    float dx=x*(.76+.9*depth)*aspect;
    float bend=sin(depth*5.4+t*.25+angle)*.21*aspect;
    float crest=sin(3.2*dx+depth*8.+t*.75)+.5*cos(dx*5.-depth*13.+t*.52);
    float y=-.23-.91*k+(.054+.078*depth)*crest+.05*cos(dx*3.1+depth*6.);
    y-=.25*gallery+(.1+.06*compact)*exitScene;
    float path=clamp(1.-intro-gallery-exitScene,0.,1.);
    float lane=1.-smoothstep(.015,.05,abs(abs(x)-.69));
    // Bend the sea into a ribbon with lit edges and a receding vanishing point.
    float roadX=x*(.032+.85*k)*aspect+bend+mix(.28,-.04,depth)*aspect;
    float roadY=-.27-.92*k+.077*sin(5.4*depth+angle+t*.25)+.056*crest*depth;
    dx=mix(dx,roadX,path)+.06*aim.x*radius;
    y=mix(y,roadY,path)+.055*aim.y*depth;
    v=vec3(dx,y,0.);
    diameter=.82+2.12*k+.44*seed.y;
    alpha=(.47+.44*seed.y)*(.69+.31*cos(depth*6.))*(1.-.52*gallery);
    alpha+=.26*(1.-smoothstep(.02,.12,depth))+.17*pow(.5+.5*crest/1.5,5.);
    float dash=pow(.5+.5*cos(24.*depth-5.*t-6.*progress),6.);
    alpha=mix(alpha,(.12+.14*seed.y+.38*lane+.16*dash)*smoothstep(.1,.69,depth),path);
    diameter+=.94*path*lane*depth+.55*fly;
    col=mix(blue,white,.27+.57*seed.x);
    col=mix(col,gold,lane*path*.61);
    alpha*=1.-.62*compact*exitScene;
    col=mix(col,aqua,.32*exitScene);
  }else if(layer==2){
    // Twisting streams of individual sparks above the horizon.
    float u=fract(seed.x+t*.017);
    float x=(2.*u-1.)*1.18;
    float key=seed.w>.84?1.:0.;
    float path=t*.52+progress*2.1;
    float angle=6.2*x+path+seed.z*.63;
    float twist=(seed.y-.5)*(.075+.12*(.5+.5*sin(3.*x-t)));
    float dist=seed.z-.5;
    float y=.482+.111*sin(x*3.9+path*.74)+.054*sin(x*7.24-path*.65)
      +twist*sin(angle)+.128*dist*cos(angle)+.028*dist*sin(x*4.);
    y+=.16*x*x+key*(.043+.092*cos(x*5.+t));
    y+=.19*(1.-intro);
    y+=.055*aim.y+.055*aim.x*x;
    v=vec3(x*aspect+.075*aim.x,y,0.);
    diameter=.9+seed.y*1.2+key*.34;
    float focus=pow(.5+.5*cos(5.5*x-t*1.28),5.);
    alpha=(.28+.46*seed.y+.28*focus+key*.12)*(.22+.78*intro+.08*exitScene);
    col=mix(mix(vec3(.34,.69,1.),white,seed.z),gold,key*.96);
    if(seed.z>.965){v.y+=(seed.y-.5)*.25;diameter*=1.35;}
  }else if(layer==4){
    // Both endpoints share a seed. Travel is reversible, including mid-gesture.
    float id=float(gl_VertexID/2);
    float head=float(gl_VertexID%2);
    vec3 h=fract((id+11.)*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yzx+33.33);
    h=fract((h.xxy+h.yxx)*h.zyx);
    float phase=fract(h.x+progress*(.48+.59*h.z));
    float angle=tau*h.y+.09*sin(progress*1.9);
    float reach=phase*phase*length(vec2(aspect,1.));
    float r=reach*(1.+head*fly*(.034+.36*h.z*h.z));
    vec2 focus=vec2(.068*aim.x,.045*aim.y+.08);
    v=vec3(focus+vec2(cos(angle),sin(angle))*r,0.);
    float strength=fly*fly*smoothstep(.09,.56,phase)*(1.-smoothstep(.81,1.,phase));
    alpha=strength*(.27+.59*h.z)*mix(.055,1.,head);
    col=mix(blue,white,h.x);
    if(h.y>.9)col=gold;
    gleam=-1.;
  }else{
    vec3 start=sculpture(src,t);
    v=start;
    if(src!=dst){
      float morph=smoothstep(.19,.81,blend);
      v=mix(start,sculpture(dst,t),morph);
      float lift=src==0?blend:(dst==0?1.-blend:0.);
      v.xy*=1.+2.3*smoothstep(0.,.54,lift)*(1.-smoothstep(.51,.96,lift));
    }
    float surge=fly*fly*(src==4&&dst==4?.24:1.);
    float theta=seed.y*tau+blend*1.6;
    float drag=surge*(.12+.88*seed.w);
    v.xy=rot(.33*surge)*v.xy;
    v.xy+=vec2(cos(theta),sin(theta))*drag*.91;
    v.z+=drag*(seed.z*2.8-.77);
    float scatter=1.-opening;
    v.xy+=vec2(cos(theta+t),sin(theta+t))*scatter*(seed.z+.2)*1.72;
    v.z+=1.34*scatter*seed.w;
    ps=3.15/max(.84,3.15-v.z);
    v.xy*=ps;
    v.xy+=aim*vec2(.046,.037);
    float glisten=sin(7.*v.x+3.*v.y-2.4*t);
    col=mix(blue,white,.43+.48*seed.x);
    col=mix(col,vec3(1.,.99,.96),.68*intro+.21*gallery);
    col=mix(col,gold,(1.-intro)*smoothstep(.82,.94,seed.y)*.97);
    col=mix(col,aqua,exitScene*.37);
    alpha*=1.-.65*exitScene;
    float density=seed.w*(.62+.22*glisten)+.5;
    diameter=(1.33+.62*seed.z+.21*glisten)*ps;
    alpha=(.53+.25*intro-.11*gallery)*density*(1.-.55*surge);
    if(gallery>.0&&seed.y>.88){
      float spark=pow(.5+.5*cos(tau*seed.x-.62*t),14.);
      alpha+=gallery*(.12+.58*spark);
      diameter+=gallery*(.12+1.3*spark);
    }
    if(seed.z>.992){
      v.xy+=vec2(seed.x-.5,seed.w-.5)*(.25+.22*sin(t+theta));
      diameter*=2.4;
      alpha*=.55;
    }
    if(exitScene>.0){
      col=mix(col,planetTint,exitScene);
      diameter*=mix(1.,planetSize,exitScene);
      alpha*=mix(1.,planetLight*mix(1.,.82,compact),exitScene);
    }
    alpha*=1.-compact*(.135+.26*gallery);
    float tablet=compact*intro*smoothstep(.51,.85,aspect);
    diameter+=.39*tablet;
    alpha*=1.+.28*tablet;
  }
  if(layer!=0&&layer!=4){
    // Short-lived cursor forces displace only the particles beneath the pointer.
    for(int i=0;i<6;i++){
      vec2 diff=v.xy-wakes[i].xy;
      float d2=dot(diff,diff);
      float f=max(0.,1.-d2*29.)*wakes[i].z;
      v.xy+=(diff+vec2(diff.y,-diff.x)*.56)*f*.54;
      col+=vec3(.21,.28,.36)*f;
    }
    if(impact.z<1.6){
      vec2 delta=v.xy-impact.xy;
      float d=length(delta);
      float shock=1.-smoothstep(.0,.22,abs(d-impact.z*1.32));
      shock*=max(0.,1.-impact.z*.71);
      v.xy+=delta/(d+.01)*shock*(.13+.08*seed.x);
      col=mix(col,vec3(1.,.71,.34),shock);
      diameter+=shock*1.6;
    }
  }
  if(light>.5)col=mix(vec3(.03,.2,.35),vec3(.22,.55,.75),seed.y);
  gl_Position=vec4(v.x/aspect,v.y,0.,1.);
  gl_PointSize=clamp(diameter*dpr,1.,32.);
  tint=vec4(col,clamp(alpha,0.,1.));
}
