// Walking routes for the animals, computed once with Recast & Detour.
//   nav61 < circuits.txt > routes.txt
// Input per circuit:  C id seed minX minY maxX maxY routes count
//   then `count` lines  P n x y x y ...   (convex areas nobody may enter)
//   then                A n x y x y ...   (points near the road: be seen here)
// Output per route:   R id n x y x y ...
#include "Recast.h"
#include "DetourNavMesh.h"
#include "DetourNavMeshBuilder.h"
#include "DetourNavMeshQuery.h"
#include <cstdio>
#include <cstring>
#include <cmath>
#include <vector>
static unsigned seed=1;static float frnd(){seed=seed*1664525u+1013904223u;return (seed>>8)/16777216.f;}
struct Poly{std::vector<float> v;};
static bool circuit(int id,float x0,float y0,float x1,float y1,int routes,const std::vector<Poly>&polys,const std::vector<float>&seen){
 rcContext ctx(false);rcConfig c;memset(&c,0,sizeof c);const float radius=.30f;
 c.cs=.08f;c.ch=.05f;c.walkableSlopeAngle=45;c.walkableHeight=8;c.walkableClimb=4;c.walkableRadius=(int)ceilf(radius/c.cs);c.maxEdgeLen=60;c.maxSimplificationError=1.1f;c.minRegionArea=400;c.mergeRegionArea=400;c.maxVertsPerPoly=6;c.detailSampleDist=0;c.detailSampleMaxError=1;
 float v[12]={x0,0,y0, x1,0,y0, x1,0,y1, x0,0,y1};int t[6]={0,2,1,0,3,2};unsigned char ar[2]={RC_WALKABLE_AREA,RC_WALKABLE_AREA};
 c.bmin[0]=x0;c.bmin[1]=-1;c.bmin[2]=y0;c.bmax[0]=x1;c.bmax[1]=2;c.bmax[2]=y1;rcCalcGridSize(c.bmin,c.bmax,c.cs,&c.width,&c.height);
 rcHeightfield*h=rcAllocHeightfield();if(!rcCreateHeightfield(&ctx,*h,c.width,c.height,c.bmin,c.bmax,c.cs,c.ch))return false;
 if(!rcRasterizeTriangles(&ctx,v,4,t,ar,2,*h,1))return false;
 rcCompactHeightfield*f=rcAllocCompactHeightfield();if(!rcBuildCompactHeightfield(&ctx,c.walkableHeight,c.walkableClimb,*h,*f))return false;rcFreeHeightField(h);
 for(const Poly&p:polys){std::vector<float> q;for(size_t i=0;i<p.v.size();i+=2){q.push_back(p.v[i]);q.push_back(0);q.push_back(p.v[i+1]);}rcMarkConvexPolyArea(&ctx,q.data(),(int)q.size()/3,-1,2,RC_NULL_AREA,*f);}
 if(!rcErodeWalkableArea(&ctx,c.walkableRadius,*f)||!rcBuildDistanceField(&ctx,*f)||!rcBuildRegions(&ctx,*f,0,c.minRegionArea,c.mergeRegionArea))return false;
 rcContourSet*cs=rcAllocContourSet();if(!rcBuildContours(&ctx,*f,c.maxSimplificationError,c.maxEdgeLen,*cs))return false;
 rcPolyMesh*m=rcAllocPolyMesh();if(!rcBuildPolyMesh(&ctx,*cs,6,*m)||!m->npolys)return false;rcFreeCompactHeightfield(f);rcFreeContourSet(cs);
 for(int i=0;i<m->npolys;i++)m->flags[i]=1;
 dtNavMeshCreateParams p;memset(&p,0,sizeof p);p.verts=m->verts;p.vertCount=m->nverts;p.polys=m->polys;p.polyAreas=m->areas;p.polyFlags=m->flags;p.polyCount=m->npolys;p.nvp=m->nvp;p.walkableHeight=.4f;p.walkableRadius=radius;p.walkableClimb=.2f;rcVcopy(p.bmin,m->bmin);rcVcopy(p.bmax,m->bmax);p.cs=c.cs;p.ch=c.ch;p.buildBvTree=true;
 unsigned char*data=0;int size=0;if(!dtCreateNavMeshData(&p,&data,&size))return false;rcFreePolyMesh(m);
 dtNavMesh nav;if(dtStatusFailed(nav.init(data,size,DT_TILE_FREE_DATA)))return false;dtNavMeshQuery q;q.init(&nav,4096);dtQueryFilter fl;fl.setIncludeFlags(1);
 auto snap=[&](float x,float y,dtPolyRef&r,float*o,float reach){float a[3]={x,0,y},e[3]={reach,2,reach};r=0;return dtStatusSucceed(q.findNearestPoly(a,e,&fl,&r,o))&&r;};
 const int n=(int)seen.size()/2;int made=0;
 for(int attempt=0;attempt<600&&made<routes&&n;attempt++){
  // A stretch of road the players look at, then a few errands around it.
  const int s=(int)(frnd()*n)%n;std::vector<float> stop;std::vector<dtPolyRef> ref;
  for(int k=0;k<4;k++){int i=(s+(int)((k<2?k:3-k)*(2+frnd()*3)))%n;float a=frnd()*6.2832f,d=.3f+frnd()*1.6f,o[3];dtPolyRef r;if(!snap(seen[i*2]+cosf(a)*d,seen[i*2+1]+sinf(a)*d,r,o,.7f))continue;stop.insert(stop.end(),o,o+3);ref.push_back(r);}
  if(ref.size()<3)continue;std::vector<float> out;bool ok=true;float len=0;
  for(size_t k=0;k<ref.size()&&ok;k++){const size_t j=(k+1)%ref.size();dtPolyRef path[512];int count=0;q.findPath(ref[k],ref[j],&stop[k*3],&stop[j*3],&fl,path,&count,512);if(!count||path[count-1]!=ref[j]){ok=false;break;}
   float sp[256*3];int ns=0;q.findStraightPath(&stop[k*3],&stop[j*3],path,count,sp,0,0,&ns,256);if(ns<2){ok=false;break;}
   for(int i=0;i<ns-1;i++){out.push_back(sp[i*3]);out.push_back(sp[i*3+2]);len+=hypotf(sp[i*3+3]-sp[i*3],sp[i*3+5]-sp[i*3+2]);}}
  if(!ok||len<4||len>26||out.size()>120)continue;
  printf("R %d %d",id,(int)out.size()/2);for(float z:out)printf(" %.2f",z);printf("\n");made++;
 }
 fprintf(stderr,"%d:%d/%d ",id,made,routes);return true;
}
int main(){char k[4];while(scanf("%3s",k)==1){int id,sd,routes,count;float a,b,c,d;if(scanf("%d %d %f %f %f %f %d %d",&id,&sd,&a,&b,&c,&d,&routes,&count)!=8)return 1;seed=sd;std::vector<Poly> ps;std::vector<float> seen;
 for(int i=0;i<=count;i++){int n;if(scanf("%3s %d",k,&n)!=2)return 2;std::vector<float> v(n*2);for(float&z:v)if(scanf("%f",&z)!=1)return 3;if(*k=='A')seen=v;else ps.push_back({v});}
 if(!circuit(id,a,b,c,d,routes,ps,seen))fprintf(stderr,"%d:errore ",id);}return 0;}
