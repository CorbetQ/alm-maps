#include "routage.h"
#include <algorithm>
#include <cmath>
#include <cstring>
#include <limits>
#include <stdexcept>
#ifdef __clang__
#pragma clang fp contract(off)
#endif

namespace alc::routes {
namespace {
constexpr double inf=std::numeric_limits<double>::infinity();
enum Profile { NORMAL,CHAIR,SENIOR,CHILD,STROLL,SHADE,LIGHT,CYCLE };
void require(bool ok) {
    if(!ok) throw std::invalid_argument("Graphe de routage");
}
// Les vues JNI sont de simples octets, même en cas de décalage d'alignement.
template<typename T> T read(const uint8_t* p) {
    T value;
    std::memcpy(&value,p,sizeof value);
    return value;
}
struct Link {
    int node[2];
    float x0,y0,x1,y1,length;
    uint32_t speed,weight,labels;
    int rules[2];
    int flags() const { return int(weight>>24); }
    int attrs() const { return int(labels>>16); }
    int mask(int arc) const { return (speed>>(24+3*(arc&1)))&7; }
    double bias(int style) const {
        const int v=attrs();
        const bool arterial=(weight&255)>=160,rough=v&1024,slow=v&128;
        switch(style) {
            case CHAIR:return (v&2048)||rough?3.2:v&256?2.4:v&2?1.:v&4?1.12:1.4;
            case SENIOR:return rough?2.2:arterial?1.9:slow?1.:1.18;
            case CHILD:return arterial?3.:slow?1.:flags()&32?1.05:1.65;
            case STROLL:return (slow?1.:1.6)*(v&64?1.:1.18);
            case SHADE:return v&64?1.:1.7;
            case LIGHT:return v&8?1.:v&16?3.2:v&32?1.18:1.9;
            case CYCLE:return flags()&16?1.:arterial?2.6:rough?2.2:1.58;
            default:return 1.;
        }
    }
    bool allowed(const Query& q) const {
        if(q.mode==0)return !(((q.options&1)||q.style==CHAIR||q.style==SENIOR)&&(flags()&1))
                             && !(q.style==CHAIR&&(attrs()&1));
        if(q.mode==2)return !(q.options&4 && flags()&8) && !(q.options&2 && flags()&4);
        return true;
    }
    double delay(const Link& next,int signal,int mode) const {
        double wait=signal==1?(mode==0?7.:12.):mode!=2?0.:signal==2?4.:signal==3?1.5:0.;
        if(mode==0 || (flags()&2)) return wait;
        if(next.flags()&2)return wait+3.;
        return wait+(((labels^next.labels)&65535)?(mode==2?3.:1.):0.);
    }
};
static_assert(sizeof(Link)==48 && sizeof(int)==4);
struct Graph {
    const uint8_t *links,*offsets,*signals,*out,*rules;
    int n,v,m,nr;
    Graph(const uint8_t* p,size_t bytes) {
        require(p && bytes>=20 && read<int>(p)==0x52544531);
        n=read<int>(p+4);v=read<int>(p+8);m=read<int>(p+12);nr=read<int>(p+16);
        require(n>0&&n<=1000000&&v>0&&v<=2000000&&m>=0&&m<=2*n&&nr>0&&nr<=4000000);
        require(bytes==20+sizeof(Link)*n+4u*(2*v+1+m+nr));
        links=p+20; offsets=links+n*sizeof(Link); signals=offsets+4*(v+1);
        out=signals+4*v;rules=out+4*m;
    }
    Link link(int arc) const {
        require(arc>=0&&arc<2*n);
        auto e=read<Link>(links+(arc/2)*sizeof(Link));
        require(std::isfinite(e.length)&&e.length>=0.);
        return e;
    }
};
struct Record { double best; int prev; uint32_t epoch; };
static_assert(sizeof(Record)==16);
struct Scratch {
    uint8_t* p;
    uint32_t epoch;
    Scratch(uint8_t* bytes,size_t size,int n):p(bytes) {
        require(p&&size==8+sizeof(Record)*2*n);
        epoch=read<uint32_t>(p)+1u;
        if(!epoch){std::memset(p,0,size);epoch=1;}
        std::memcpy(p,&epoch,4);
        p+=8;
    }
    Record get(int a) const {
        auto r=read<Record>(p+sizeof(Record)*a);
        return r.epoch==epoch?r:Record{inf,-1,0};
    }
    void set(int a,double cost,int prev) {
        Record r{cost,prev,epoch};
        std::memcpy(p+sizeof(Record)*a,&r,sizeof r);
    }
};
bool banned(const Graph& g,const Scratch& data,int index,int arc,int previous,int bit) {
    if(bit==1)return false;
    if(arc==(previous^1))return true;
    if(index==0)return false;
    auto word=[&](){
        require(index>0&&index<g.nr);
        return read<int>(g.rules+4*(index++));
    };
    int count=word();
    require(count>0&&count<=g.nr/2);
    while(count--){
        const int mask=word(),length=word();
        require(length>=0&&length<=254&&length<=g.nr-index);
        if(mask&bit){
            int a=previous,i=0;
            while(i<length && a>=0 && read<int>(g.rules+4*(index+i))==a){
                require(a<2*g.n);
                a=data.get(a).prev;
                ++i;
            }
            if(i==length)return true;
        }
        index+=length;
    }
    return false;
}

// Reproduit les choix à priorité égale de java.util.PriorityQueue.
// std::priority_queue est libre de changer l'ordre des chemins ex æquo.
struct State { int arc; double cost,priority; };
struct Queue {
    std::vector<State> items;
    void push(State s) {
        size_t i=items.size();
        items.push_back(s);
        while(i>0){
            size_t parent=(i-1)/2;
            if(items[parent].priority<=s.priority)break;
            items[i]=items[parent];i=parent;
        }
        items[i]=s;
    }
    State pop() {
        auto first=items.front(),last=items.back();
        items.pop_back();
        size_t n=items.size(),i=0;
        while(i<n/2){
            size_t child=2*i+1;
            if(child+1<n&&items[child].priority>items[child+1].priority)++child;
            if(last.priority<=items[child].priority)break;
            items[i]=items[child];i=child;
        }
        if(n)items[i]=last;
        return first;
    }
};
}

std::vector<int> find(const void* data,size_t bytes,void* scratch,size_t capacity,
                      const Query& q,const uint8_t* closed,size_t count) {
    const Graph g(static_cast<const uint8_t*>(data),bytes);
    require(!closed || count==size_t(g.n));
    require(q.mode>=0&&q.mode<=2&&q.style>=NORMAL&&q.style<=CYCLE&&q.options>=0&&q.options<=7);
    require(q.start>=0&&q.start<g.n&&q.end>=0&&q.end<g.n);
    require(q.from>=0&&q.from<=g.link(2*q.start).length&&q.to>=0&&q.to<=g.link(2*q.end).length);
    require(std::isfinite(q.x)&&std::isfinite(q.y)&&q.pace>=1.&&q.pace<=2.);
    Scratch records(static_cast<uint8_t*>(scratch),capacity,g.n);
    Queue queue;
    const int bit=1<<q.mode,shift=8*q.mode;
    const double unit=q.mode==0?36.:q.mode==1?7.2:3.6;
    const double lower=q.mode==0?3.6/4.71:q.mode==1?3.6/16.51:3.6/110.;
    int finalArc=-1,before=-1;
    double winner=inf;
    auto visit=[&](const Link& e,int arc,int prev,double price,double from){
        if(!(e.mask(arc)&bit)||!e.allowed(q)||(closed&&closed[arc/2]))return;
        const double pace=q.pace*e.bias(q.style),rate=((e.weight>>shift)&255)*.01;
        int speed=(e.speed>>shift)&255;
        require(speed>0&&speed<128&&rate>0.);
        auto cost=[&](double meters){return price+meters*unit*rate/speed*pace;};
        if(arc/2==q.end){
            double meters=(q.to-from)*((arc&1)?-1:1);
            if(meters>=-.001){
                double score=cost(std::max(0.,meters));
                if(score<winner){winner=score;finalArc=arc;before=prev;}
            }
        }
        double end=cost((arc&1)?from:e.length-from);
        if(end>=records.get(arc).best)return;
        double dx=((arc&1)?e.x0:e.x1)-q.x,dy=((arc&1)?e.y0:e.y1)-q.y;
        double priority=end+std::sqrt(dx*dx+dy*dy)*lower;
        require(std::isfinite(priority));
        if(priority>=winner)return;
        records.set(arc,end,prev);
        queue.push({arc,end,priority});
    };
    for(int a=q.start*2;a<=q.start*2+1;++a)visit(g.link(a),a,-1,0.,q.from);
    while(!queue.items.empty()){
        const auto s=queue.pop();
        if(s.priority>=winner)break;
        int arc=s.arc;
        if(s.cost!=records.get(arc).best)continue;
        const auto in=g.link(arc);
        int node=in.node[(arc&1)^1];
        require(node>=0&&node<g.v);
        int begin=read<int>(g.offsets+node*4),end=read<int>(g.offsets+node*4+4);
        require(begin>=0&&begin<=end&&end<=g.m);
        int signal=read<int>(g.signals+node*4);
        for(int j=begin;j<end;++j){
            int next=read<int>(g.out+j*4);
            const auto e=g.link(next);
            require(e.node[next&1]==node);
            if(!(e.mask(next)&bit))continue;
            double from=(next&1)?e.length:0.;
            bool endpoint=s.cost<.01 || (next/2==q.end&&std::abs(from-q.to)<.01);
            if(!endpoint&&banned(g,records,e.rules[next&1],next,arc,bit))continue;
            visit(e,next,arc,s.cost+(endpoint?0.:in.delay(e,signal,q.mode)),from);
        }
    }
    if(finalArc<0)return {};
    std::vector<int> path{finalArc};
    for(int a=before;a>=0;a=records.get(a).prev){
        require(a<2*g.n&&path.size()<=size_t(g.n)*2);
        path.push_back(a);
    }
    std::reverse(path.begin(),path.end());
    return path;
}

Position project(const void* line,size_t bytes,double lat,double lon,double scale,
                 double previous,double permitted) {
    struct Point { double y,x,cum; };
    static_assert(sizeof(Point)==24);
    require(line&&bytes>=sizeof(Point)&&bytes%sizeof(Point)==0&&bytes<=64000000);
    auto p=static_cast<const uint8_t*>(line);
    Point a=read<Point>(p);
    Position result{0,a.y,a.x,0.};
    double best=inf;
    for(int i=1;i<int(bytes/sizeof(Point));++i){
        Point b=read<Point>(p+i*sizeof(Point));
        double dx=(b.x-a.x)*scale,dy=b.y-a.y;
        double t=std::clamp((dx*(lon-a.x)*scale+dy*(lat-a.y))/std::max(1e-20,dx*dx+dy*dy),0.,1.);
        double y=a.y+t*dy,x=a.x+t*(b.x-a.x),m=a.cum+t*(b.cum-a.cum);
        double skip=previous<0.?0.:std::max(0.,std::abs(m-previous)-permitted);
        double vx=(x-lon)*std::cos((y+lat)*.5*0.017453292519943295);
        double score=std::hypot(vx,y-lat)*111195.08+std::min(42.,.38*skip);
        if(score<best){best=score;result={i-1,y,x,m};}
        a=b;
    }
    return result;
}
}
