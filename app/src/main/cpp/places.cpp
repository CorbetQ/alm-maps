// Annuaire ALC3. Les nombres du fichier sont en ordre réseau. La copie
// indexée est en ordre natif, avec des décalages et aucun pointeur persistant.
#include <jni.h>
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <limits>
#include <numeric>
#include <stdexcept>
#include <string>
#include <string_view>
#include <vector>

namespace {
using Str = std::string_view;
using I = int32_t;
using U = uint32_t;
constexpr I absent = std::numeric_limits<I>::min();
struct Header {
    U size, entries, rows, firstRoad, roads, houses, cities, dictionary;
};
struct Row {
    U id;
    I lat, lon;
    U name, category, address, hours, price, info, website, phone, photo, visit, source;
    U key, area, aliases;
};
struct House {
    I number;
    U tag;
    I lat, lon;
    U address, row;
};
struct Text { U offset, length; };
static_assert(sizeof(Header)==32 && sizeof(Row)==68 && sizeof(House)==24 && sizeof(Text)==8);
void check(bool ok) {
    if (!ok) throw std::invalid_argument("Annuaire ALC3 invalide ou incomplet");
}
bool begins(Str value, Str prefix) { return value.substr(0, prefix.size()) == prefix; }

struct Reader {
    const unsigned char *ptr;
    size_t left;
    U next(unsigned n=4) {
        check(left>=n);
        left-=n;
        U r=0;
        while (n--) r=(r<<8)|*ptr++;
        return r;
    }
    Str text() {
        U n=next(2);
        check(left>=n);
        Str str(reinterpret_cast<const char*>(ptr),n);
        ptr+=n;
        left-=n;
        return str;
    }
};

struct Build {
    Header header{};
    std::vector<Text> words;
    std::string text;
    std::vector<Row> rows;
    std::vector<House> houses;
    std::vector<U> starts, ids, cities;
    U add(Str s) {
        check(s.size()<=65535);
        words.push_back({U(text.size()),U(s.size())});
        text.append(s.data(),s.size());
        return U(words.size()-1);
    }
    Str get(U k) const {
        auto w=words[k];
        return Str(text.data()+w.offset,w.length);
    }
    void read(Reader r) {
        check(r.next()==0x414c4333);
        U dict=r.next(), n=r.next();
        auto &h=header;
        h.firstRoad=r.next(); h.roads=r.next(); h.houses=r.next();
        check(dict>0 && dict<=500000 && n>0 && n<=150000 && h.firstRoad<=n &&
              h.roads<=n-h.firstRoad && h.houses<=600000);
        check(r.left>=dict*2+n*68+h.roads*4+h.houses*20);
        words.reserve(dict+35); rows.reserve(n+2); houses.reserve(h.houses);
        bool monument=false;
        for (U i=0;i<dict;++i) {
            Str value=r.text();
            if (value=="v:iceparc") monument=true;
            add(value);
        }
        auto field=[&]() { U x=r.next(); check(x<dict); return x; };
        for (U i=0;i<n;++i) {
            Row row{field(),I(r.next()),I(r.next()),field(),field(),field(),field(),field(),
                    field(),field(),field(),field(),field(),field(),field(),field(),field()};
            if (begins(get(row.id),"c:")) cities.push_back(i);
            if (get(row.id)=="v:iceparc") row.aliases=add(std::string(get(row.aliases))+" icepark ice parc patinoire");
            rows.push_back(row);
        }
        // Les numéros BAN référencent les rangs d’origine. Les deux fiches
        // d’architecture complémentaires sont donc ajoutées après les rues.
        if (monument) {
            U empty=add(""), heritage=add("Patrimoine");
            rows.push_back({add("arch:meta"),474792878,-5478239,add("Métamorphose"),heritage,
                add("Saint-Serge, Angers"),empty,empty,
                add("À côté de la patinoire, plusieurs ailes entourent un passage et des terrasses plantées."),
                add("https://hamonic-masson.com/projet/metamorphose/"),empty,add("apercus/aubin-meta2.webp"),empty,
                add("Hamonic + Masson · IGN BD TOPO · Vue illustrée"),
                add("metamorphose"),add("saint serge angers"),add("metamorphose")});
            rows.push_back({add("arch:kalo"),474871999,-5196508,add("Les Kalouguine"),heritage,
                add("Monplaisir, Angers"),empty,empty,
                add("Résidence de neuf immeubles aux façades sculptées. Les vues de la carte se découvrent depuis l’espace public."),
                add("https://pop.culture.gouv.fr/notice/merimee/IA49006319"),empty,add("apercus/aubin-kalo.webp"),empty,
                add("Inventaire général, IA49006319 · IGN BD TOPO · Vue illustrée"),
                add("les kalouguine"),add("monplaisir angers"),add("kalougine kamougine kalouguine residence")});
        }
        for (U i=0;i<h.roads;++i) {
            starts.push_back(U(houses.size()));
            U count=r.next();
            check(count<=h.houses-houses.size());
            for (U j=0;j<count;++j) {
                House a{I(r.next()),field(),I(r.next()),I(r.next()),field(),h.firstRoad+i};
                if (j) check(a.number>=houses.back().number);
                houses.push_back(a);
            }
        }
        starts.push_back(U(houses.size()));
        check(houses.size()==h.houses && !r.left);
        ids.resize(rows.size());
        std::iota(ids.begin(),ids.end(),0);
        auto id=[&](U i) {return get(rows[i].id);};
        std::sort(ids.begin(),ids.end(),[&](U i,U j){return id(i)<id(j);});
        for (size_t i=1;i<ids.size();++i) check(id(ids[i-1])!=id(ids[i]));
        h.rows=U(rows.size()); h.entries=U(words.size()); h.cities=U(cities.size());
        h.dictionary=U(sizeof(Header)+h.rows*sizeof(Row)+h.houses*sizeof(House)+
                       (starts.size()+ids.size()+cities.size())*sizeof(U));
        U base=h.dictionary+U(words.size()*sizeof(Text));
        h.size=base+U(text.size());
        for (auto &w:words) w.offset+=base;
    }
    jobject finish(JNIEnv *env) {
        jclass cls=env->FindClass("java/nio/ByteBuffer");
        if (!cls) return nullptr;
        auto create=env->GetStaticMethodID(cls,"allocateDirect","(I)Ljava/nio/ByteBuffer;");
        if (!create) return nullptr;
        jobject result=env->CallStaticObjectMethod(cls,create,jint(header.size));
        if (env->ExceptionCheck() || !result) return nullptr;
        auto *p=static_cast<char*>(env->GetDirectBufferAddress(result));
        check(p && env->GetDirectBufferCapacity(result)==header.size);
        std::memcpy(p,&header,sizeof(Header)); p+=sizeof(Header);
        auto copy=[&](const auto &v){
            size_t n=v.size()*sizeof(v[0]);
            if (n) std::memcpy(p,v.data(),n);
            p+=n;
        };
        copy(rows); copy(houses); copy(starts); copy(ids); copy(cities); copy(words); copy(text);
        return result;
    }
};

struct Index {
    const char *base;
    const Header *h;
    const Row *rows;
    const House *houses;
    const U *starts, *ids, *cities;
    const Text *words;
    Index(JNIEnv *env,jobject buffer) {
        check(buffer);
        base=static_cast<const char*>(env->GetDirectBufferAddress(buffer));
        auto n=env->GetDirectBufferCapacity(buffer);
        check(base && n>=jlong(sizeof(Header)) && uintptr_t(base)%alignof(Header)==0);
        h=reinterpret_cast<const Header*>(base);
        check(n==h->size && h->rows<=150002 && h->houses<=600000 && h->roads<=h->rows &&
              h->cities<=h->rows && h->entries<=500035 &&
              h->dictionary==sizeof(Header)+sizeof(Row)*h->rows+sizeof(House)*h->houses+
                             (h->roads+1+h->rows+h->cities)*sizeof(U) &&
              h->dictionary+sizeof(Text)*h->entries<=h->size);
        rows=reinterpret_cast<const Row*>(h+1);
        houses=reinterpret_cast<const House*>(rows+h->rows);
        starts=reinterpret_cast<const U*>(houses+h->houses);
        ids=starts+h->roads+1;
        cities=ids+h->rows;
        words=reinterpret_cast<const Text*>(base+h->dictionary);
    }
    Str get(U id) const {
        check(id<h->entries);
        const Text t=words[id];
        check(t.offset<=h->size && t.length<=h->size-t.offset);
        return Str(base+t.offset,t.length);
    }
    I lookup(Str id) const {
        auto p=std::lower_bound(ids,ids+h->rows,id,[&](U i,Str s){
            check(i<h->rows); return get(rows[i].id)<s;
        });
        return p!=ids+h->rows && *p<h->rows && get(rows[*p].id)==id ? I(*p) : absent;
    }
    // Un indice négatif est le complément binaire d’un rang BAN, jamais
    // un pointeur. Le suffixe « b » accepte « bis » uniquement en recherche.
    I house(U row,I number,Str suffix,bool strict) const {
        U road=row-h->firstRoad;
        if (road>=h->roads) return absent;
        U lo=starts[road], hi=starts[road+1];
        check(lo<=hi && hi<=h->houses);
        auto a=std::lower_bound(houses+lo,houses+hi,number,[](House x,I n){return x.number<n;});
        I found=absent;
        for (;a<houses+hi && a->number==number;++a) {
            Str sub=get(a->tag);
            if (sub==suffix) return ~I(a-houses);
            if (!strict && found==absent && suffix=="b" && sub=="bis") found=~I(a-houses);
        }
        return found;
    }
    I identify(Str id) const {
        I direct=lookup(id);
        if (direct!=absent || !begins(id,"a:")) return direct;
        id.remove_prefix(2);
        auto a=id.find('_');
        if (a==Str::npos) return absent;
        auto b=id.find('_',a+1);
        if (b==Str::npos) return absent;
        I row=lookup("s:"+std::string(id.substr(0,b)));
        if (row<0) return absent;
        id.remove_prefix(b+1);
        auto c=id.find('_');
        Str number=id.substr(0,c), suffix=c==Str::npos?"":id.substr(c+1);
        if (number.size()<5 || number.size()>10 || (number.size()>5 && number[0]=='0') ||
            (c!=Str::npos && suffix.empty()) || suffix.find('_')!=Str::npos) return absent;
        int64_t value=0;
        for (char d:number) {
            if (d<'0' || d>'9') return absent;
            value=value*10+d-'0';
        }
        if (value>INT32_MAX) return absent;
        return house(U(row),I(value),suffix,true);
    }
};

bool prefix(Str text,Str token) {
    for (auto k=text.find(token);k!=Str::npos;k=text.find(token,k+1))
        if (!k || text[k-1]==' ') return true;
    return false;
}
Str consume(Str &s) {
    auto k=s.find(' ');
    auto word=s.substr(0,k);
    s.remove_prefix(k==Str::npos?s.size():k+1);
    return word;
}
bool similar(Str text,Str token) {
    const auto n=token.size();
    while (!text.empty()) {
        auto word=consume(text);
        auto m=word.size();
        if (m+1<n || m>n+1) continue;
        size_t k=0;
        while (k<n && k<m && token[k]==word[k]) ++k;
        if (k==n || k==m) return true;
        if (n==m && k+1<n && token[k]==word[k+1] && token[k+1]==word[k] &&
            token.substr(k+2)==word.substr(k+2)) return true;
        if (token.substr(k+(n>=m))==word.substr(k+(m>=n))) return true;
    }
    return false;
}
bool among(Str word,std::initializer_list<Str> allowed) {
    return std::find(allowed.begin(),allowed.end(),word)!=allowed.end();
}
Str intention(Str words) {
    static constexpr std::pair<Str,Str> names[]={
        {"restaurants","Restaurants"},{"resto","Restaurants"},{"restaurant","Restaurants"},
        {"loisirs","Loisirs"},{"cafes","Cafés"},{"parcs","Parcs"},{"parc","Parcs"},
        {"services","Services"},{"sante","Santé"},{"culture","Culture"},{"patrimoine","Patrimoine"},
        {"hebergement","Hébergement"},{"commerces","Commerces"},{"transports","Transports"}
    };
    for (auto item:names) if (words==item.first) return item.second;
    return {};
}
struct Query {
    Str words, category, phrase, suffix, typed;
    I number=-1;
    bool onlyCategory=false, onlyAccess=false, canFuzzy=false;
    std::vector<Str> tokens,required;
    std::string numberPrefix,phrasePrefix;
    void address() {
        size_t n=0;
        I value=0;
        while (n<words.size() && words[n]>='0' && words[n]<='9') {
            if (n==4) return;
            value=value*10+words[n++]-'0';
        }
        if (!n || n==words.size()) return;
        bool separate=words[n]==' ';
        Str rest=words.substr(n+separate);
        Str tail=rest;
        Str letter=consume(tail);
        if (!tail.empty() && (among(letter,{"bis","ter","qua","qui"}) ||
                (letter.size()==1 && letter.front()>='a' && letter.front()<='z'))) {
            suffix=letter;
            rest=tail;
        } else if (!separate) return;
        if (rest.empty()) return;
        number=value;
        numberPrefix=std::to_string(value)+" ";
        phrase=rest;
    }
    Query(Str raw,Str filter):words(raw),category(filter) {
        if (among(raw,{"pres de moi","autour de moi","a proximite"})) words={};
        auto intent=intention(words);
        if (category.empty()) category=intent;
        onlyCategory=!category.empty() && intent==category;
        onlyAccess=among(words,{"accessibilite","acceslibre"});
        phrase=words;
        address();
        phrasePrefix=std::string(phrase)+" ";
        Str rest=phrase;
        while (!rest.empty()) {
            auto word=consume(rest);
            if (!among(word,{"de","du","des","la","le","les","l","d","a","un","une","au",
                      "aux","et","en","pres","proximite","autour","moi"})) tokens.push_back(word);
        }
        if (tokens.empty() && !phrase.empty()) tokens.push_back(phrase);
        for (auto token:tokens) {
            if (token.size()>=4) canFuzzy=true;
            if (among(token,{"pmr","fauteuil","rampe","adaptes","sanitaires","plain","malentendant",
                             "balise","sonore"})) required.push_back(token);
            if (typed.empty() && among(token,{"boulangerie","hotel","musee","pharmacie","parking","cinema",
                 "poste","toilettes","supermarche","epicerie","wc","veterinaire","opticien","coiffeur",
                 "restaurant","cafe","banque","bar","ecole","librairie","fleuriste","marche","pizza",
                 "gare","tram","bus"})) typed=token;
        }
    }
};
double distance(double lat,double lon,I latitude,I longitude) {
    auto y=latitude/1e7, x=longitude/1e7;
    double dx=(lon-x)*std::cos((lat+y)*0.5*0.017453292519943295);
    return std::hypot(dx,lat-y)*111195.08;
}
struct Match { I value, score; double metres; Str id; };
bool before(const Match &a,const Match &b) {
    if (a.score!=b.score) return a.score<b.score;
    if (a.metres!=b.metres) return a.metres<b.metres;
    return a.id<b.id;
}

std::vector<jint> search(const Index &db,const Query &q,double lat,double lon,U limit) {
    limit=std::min(limit,db.h->rows);
    if (!limit || !std::isfinite(lat) || !std::isfinite(lon)) return {};
    std::vector<Match> result;
    result.reserve(limit);
    const Row *city=nullptr;
    for (U j=0;j<db.h->cities;++j) {
        check(db.cities[j]<db.h->rows);
        const auto &r=db.rows[db.cities[j]];
        if (db.get(r.key)==q.words) city=&r;
    }
    // Le tas ne retient que les meilleurs résultats. Aucun objet Kotlin
    // n'est créé pour les dizaines de milliers de candidats non retenus.
    auto add=[&](I value,I score,I y,I x,Str id){
        if (result.size()==limit && result.front().score<score) return;
        Match hit{value,score,distance(lat,lon,y,x),id};
        if (result.size()==limit) {
            if (!before(hit,result.front())) return;
            std::pop_heap(result.begin(),result.end(),before);
            result.pop_back();
        }
        result.push_back(hit);
        std::push_heap(result.begin(),result.end(),before);
    };
    auto scan=[&](bool fuzzy) {
        for (U i=0;i<db.h->rows;++i) {
            const auto &row=db.rows[i];
            auto category=db.get(row.category);
            if (!q.category.empty() && category!=q.category) continue;
            if (q.onlyAccess) {
                if (db.get(row.source).find("Acceslibre")!=Str::npos) add(i,0,row.lat,row.lon,db.get(row.id));
                continue;
            }
            if (q.words.empty() || q.onlyCategory) {
                if (!q.category.empty() || category!="Adresses") add(i,0,row.lat,row.lon,db.get(row.id));
                continue;
            }
            auto name=db.get(row.key), aliases=db.get(row.aliases), area=db.get(row.area);
            if (std::any_of(q.required.begin(),q.required.end(),[&](Str w){return !prefix(aliases,w);})) continue;
            if (city && category=="Adresses" && name==q.words && begins(db.get(row.id),"o:") &&
                distance(city->lat/1e7,city->lon/1e7,row.lat,row.lon)<1500) continue;
            bool numbered=q.number>=0 && i-db.h->firstRoad<db.h->roads;
            if (q.number>=0 && !numbered && name!=q.words && !begins(name,q.numberPrefix)) continue;
            I score=0;
            bool typo=false,rejected=false;
            for (auto token:q.tokens) {
                if (name==token) continue;
                if (prefix(name,token)) ++score;
                else if (prefix(aliases,token)) score+=4;
                else if (prefix(area,token)) score+=6;
                else if (token.size()>3 && name.find(token)!=Str::npos) score+=8;
                else if (fuzzy && token.size()>=4 &&
                        (similar(name,token)||similar(aliases,token)||similar(area,token))) {
                    typo=true;
                    score+=16;
                } else { rejected=true; break; }
            }
            if (rejected || fuzzy!=typo) continue;
            if (name==q.phrase) score=-2;
            else if (begins(name,q.phrasePrefix)) --score;
            if (score>0 && q.phrase.size()>3 && name.find(q.phrase)!=Str::npos &&
                    db.get(row.visit).find_first_not_of(" \t\r\n")!=Str::npos) --score;
            if (!q.typed.empty() && !typo) {
                if (category!="Adresses" && prefix(aliases,q.typed)) score=q.tokens.size()==1?-4:score-5;
                else score+=4;
            }
            if (numbered) {
                I hit=db.house(i,q.number,q.suffix,false);
                if (hit!=absent) {
                    const auto &a=db.houses[~hit];
                    add(hit,score-5,a.lat,a.lon,db.get(row.id));
                }
            } else add(i,score,row.lat,row.lon,db.get(row.id));
        }
    };
    scan(false);
    if (q.canFuzzy && !q.onlyAccess && !q.onlyCategory && result.size()<std::min(limit,4u)) scan(true);
    std::sort_heap(result.begin(),result.end(),before);
    std::vector<jint> ids;
    ids.reserve(result.size());
    for (auto &item:result) ids.push_back(item.value);
    return ids;
}

struct Utf {
    JNIEnv *env;
    jstring s;
    const char *value;
    Utf(JNIEnv *e,jstring input):env(e),s(input),value(input?env->GetStringUTFChars(s,nullptr):nullptr) {
        if (s && !value) throw std::bad_alloc();
    }
    ~Utf(){ if (value) env->ReleaseStringUTFChars(s,value); }
    Str str() const { return value?Str(value):Str{}; }
};
void error(JNIEnv *env) {
    if (env->ExceptionCheck()) return;
    try { throw; }
    catch (const std::bad_alloc &) { env->ThrowNew(env->FindClass("java/lang/OutOfMemoryError"),"Index ALC3"); }
    catch (...) { env->ThrowNew(env->FindClass("java/lang/IllegalArgumentException"),"Index ALC3 invalide"); }
}
} // namespace

extern "C" JNIEXPORT jobject JNICALL
Java_fr_angersloire_carte_AnnuaireNatif_ouvrir(JNIEnv *env,jobject,jbyteArray data) {
    try {
        check(data);
        auto length=env->GetArrayLength(data);
        auto *src=env->GetByteArrayElements(data,nullptr);
        if (!src) return nullptr;
        Build b;
        try { b.read({reinterpret_cast<const unsigned char*>(src),size_t(length)}); }
        catch (...) { env->ReleaseByteArrayElements(data,src,JNI_ABORT); throw; }
        env->ReleaseByteArrayElements(data,src,JNI_ABORT);
        return b.finish(env);
    } catch (...) { error(env); return nullptr; }
}

extern "C" JNIEXPORT jint JNICALL
Java_fr_angersloire_carte_AnnuaireNatif_identifier(JNIEnv *env,jobject,jobject index,jstring id) {
    try {
        Utf text(env,id);
        return Index(env,index).identify(text.str());
    } catch (...) { error(env); return absent; }
}

extern "C" JNIEXPORT jintArray JNICALL
Java_fr_angersloire_carte_AnnuaireNatif_chercher(JNIEnv *env,jobject,jobject index,jstring raw,
        jdouble lat,jdouble lon,jstring category,jint limit) {
    try {
        Utf text(env,raw), filter(env,category);
        auto hits=search(Index(env,index),Query(text.str(),filter.str()),lat,lon,U(std::max(0,limit)));
        auto answer=env->NewIntArray(jsize(hits.size()));
        if (answer && !hits.empty()) env->SetIntArrayRegion(answer,0,jsize(hits.size()),hits.data());
        return answer;
    } catch (...) { error(env); return nullptr; }
}

// Un clic s'effectue à l'échelle de quelques mètres. Le rectangle conservateur
// écarte les lieux lointains avant le décodage du nom et la distance exacte.
extern "C" JNIEXPORT jint JNICALL
Java_fr_angersloire_carte_AnnuaireNatif_pointer(JNIEnv *env,jobject,jobject index,
        jdouble lat,jdouble lon,jstring title,jdouble scale) {
    try {
        Index db(env,index);
        Utf text(env,title);
        if (!std::isfinite(lat)||!std::isfinite(lon)||!std::isfinite(scale)||scale<=0)
            return absent;
        double best=title ? 460. : std::clamp(22./scale,8.,45.);
        const auto dy=best/111195.08, dx=dy/std::max(.000001,std::cos((std::abs(lat)+dy)*.017453292519943295));
        I result=absent;
        for (U i=0;i<db.h->rows;++i) {
            const auto &r=db.rows[i];
            if (std::abs(r.lat/1e7-lat)>dy || std::abs(r.lon/1e7-lon)>dx) continue;
            if (title ? db.get(r.name)!=text.str() : db.get(r.category)=="Adresses") continue;
            const auto d=distance(lat,lon,r.lat,r.lon);
            if (d<best) { result=I(i); best=d; }
        }
        return result;
    } catch (...) { error(env); return absent; }
}
