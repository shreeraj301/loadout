#include <cmath>
#include <cstdio>
#include <algorithm>
using namespace std;
const int N=1440;
static unsigned char frame[N][N][4];
double clip(double a){return clamp(a,0.,1.);}
double gauss(double x){return exp(-x*x);}
double rand(double x){double a=sin(x*716.4746+3.21)*92863.12;return (a-floor(a))-.5;}
double ramp(double t,double a,double b){return clip((t-a)/(b-a));}
int main(){
for(int y=0;y<N;y++)for(int x=0;x<N;x++){
 double a=(x-N/2.+.5)/(N/2.),b=(y-N/2.+.5)/(N/2.),r=hypot(a,b),q=atan2(b,a);
 double I=0;double l=cos(q+2.23),L=.54+.46*l;
 double e=sin(q*3.-.4);
 double ring=r*4872.;double rough=rand(floor(ring))*10+rand(floor(ring*.4)+700)*6+rand(floor(ring*6+cos(q*4)*2))*12;
 double t=cos(2*q+4.6)*.5+.5;
 double ss=.47*pow(t,7)+.12*pow(1-t,2)+.38*pow(t,.5)+.24*pow(cos(q-.14),24)+.17*e+.11*cos(6*q);
 double grain=rand(x+9617.74*y);
 if(r>.993)I=0;
 else if(r>.979)I=12+14*(1-L)+17*(1-L)*ramp(r,.978,.993);
 else if(r>.968)I=18+18*(1-L)+45*(1-L)*ramp(r,.976,.98);
 else if(r>.951)I=9+6*L;
 else if(r>.932)I=62+72*L+50*ss+60*l*ramp(r,.932,.95);
 else if(r>.92)I=36+54*ss+27*L+grain*10;
 else if(r>.91)I=16+23*ss;
 else if(r>.896)I=23+17*ss+50*L;
 else if(r>.876)I=16+17*L+7*ss;
 else if(r>.849)I=21+30*L+14*ss+22*l*ramp(r,.85,.87);
 else if(r>.83)I=9+6*L;
 else if(r>.821)I=30+24*ss+65*(1-L);
 else if(r>.814)I=130+64*ss;
 else if(r>.8)I=57+108*L+78*ss;
 else if(r>.654)I=80+128*ss+rough*1.7+12*L-30*gauss((r-.659)/.014);
 else if(r>.642)I=31+54*(1-L)+24*ss;
 else if(r>.631)I=11;
 else if(r>.622)I=9+30*L;
 else if(r>.612)I=10+74*L;
 else I=19+18*L+5*ss+grain*12-10*gauss((r-.61)/.018)+7*(1-r/.61);
 if(r>.83&&r<.92)I+=rough*.26;
 if(r<.63)I=I*(.76+.24*ramp(r,.51,.61))+9*gauss((r-.33)/.32);
 I+=grain*6;
 for(int k=0;k<3;k++)frame[y][x][k]=round(clamp(I*(.986+.018*k),0.,255.));
 frame[y][x][3]=round(255*ramp(r,.994,.991));
}
fwrite(frame,sizeof(frame),1,stdout);
}
