#include <sqlite3.h>
#include <charconv>
#include <filesystem>
#include <iostream>
#include <initializer_list>
#include <memory>
#include <stdexcept>
#include <string>
#include <string_view>
#include <utility>
#ifndef _WIN32
#include <sys/stat.h>
#endif
using std::string;
using std::string_view;
struct Fault final : std::runtime_error {
    int status;
    Fault(int s, const char* m) : runtime_error(m), status(s) {}
};
using DbPtr = std::unique_ptr<sqlite3, decltype(&sqlite3_close)>;
using StmtPtr = std::unique_ptr<sqlite3_stmt, decltype(&sqlite3_finalize)>;

struct Database {
    DbPtr db{nullptr, sqlite3_close};
    explicit Database(const string& path, bool initialize) {
        sqlite3* handle{};
        const int flags=SQLITE_OPEN_READWRITE|(initialize?SQLITE_OPEN_CREATE:0);
        const int rc=sqlite3_open_v2(path.c_str(),&handle,flags,nullptr);
        db.reset(handle);
        if(rc!=SQLITE_OK) throw Fault(70,"database_open_failed");
        if(sqlite3_busy_timeout(db.get(),4000)!=SQLITE_OK) throw Fault(70,"database_setup_failed");
        exec("PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF; PRAGMA synchronous=FULL;");
    }
    void exec(const char* sql) const {
        if(sqlite3_exec(db.get(),sql,nullptr,nullptr,nullptr)!=SQLITE_OK)
            throw Fault(70,"database_operation_failed");
    }
};
struct Statement {
    StmtPtr s{nullptr,sqlite3_finalize};
    Statement(const Database& d,const char* sql) {
        sqlite3_stmt* raw{};
        const auto rc=sqlite3_prepare_v2(d.db.get(),sql,-1,&raw,nullptr);
        s.reset(raw);
        if(rc!=SQLITE_OK) throw Fault(70,"database_statement_failed");
    }
    void text(int i,string_view value) {
        if(sqlite3_bind_text(s.get(),i,value.data(),static_cast<int>(value.size()),SQLITE_TRANSIENT)!=SQLITE_OK)
            throw Fault(70,"database_bind_failed");
    }
    void num(int i,sqlite3_int64 value) {
        if(sqlite3_bind_int64(s.get(),i,value)!=SQLITE_OK) throw Fault(70,"database_bind_failed");
    }
    bool step() {
        const auto rc=sqlite3_step(s.get());
        if(rc==SQLITE_ROW) return true;
        if(rc==SQLITE_DONE) return false;
        throw Fault(70,"database_step_failed");
    }
    string get(int col) const {
        const auto* p=sqlite3_column_text(s.get(),col);
        if(!p) return {};
        return string(reinterpret_cast<const char*>(p),static_cast<size_t>(sqlite3_column_bytes(s.get(),col)));
    }
    sqlite3_int64 number(int col) const {return sqlite3_column_int64(s.get(),col);}
};
struct Transaction {
    const Database& d; bool open=true;
    explicit Transaction(const Database& source):d(source){d.exec("BEGIN IMMEDIATE");}
    Transaction(const Transaction&)=delete;
    Transaction& operator=(const Transaction&)=delete;
    void commit(){d.exec("COMMIT");open=false;}
    ~Transaction(){if(open)sqlite3_exec(d.db.get(),"ROLLBACK",nullptr,nullptr,nullptr);}
};
constexpr auto schema=R"sql(
CREATE TABLE IF NOT EXISTS tenants (
 id TEXT PRIMARY KEY
) STRICT;
CREATE TABLE IF NOT EXISTS actors (
 tenant TEXT NOT NULL REFERENCES tenants(id), actor TEXT NOT NULL, role TEXT NOT NULL
 CHECK(role IN ('viewer','inspector','foreman')), PRIMARY KEY(tenant,actor), UNIQUE(actor)
) STRICT;
CREATE TABLE IF NOT EXISTS revisions (
 tenant TEXT NOT NULL REFERENCES tenants(id), project TEXT NOT NULL, plan TEXT NOT NULL,
 revision TEXT NOT NULL, approved INTEGER NOT NULL CHECK(approved IN (0,1)),
 PRIMARY KEY(tenant,project,plan,revision)
) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS one_approved ON revisions(tenant,project,plan) WHERE approved=1;
CREATE TABLE IF NOT EXISTS issues (
 id INTEGER PRIMARY KEY, tenant TEXT NOT NULL, project TEXT NOT NULL, plan TEXT NOT NULL,
 revision TEXT NOT NULL, reporter TEXT NOT NULL, foreman TEXT NOT NULL, summary TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('assigned','acknowledged')),
 created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 acknowledged TEXT,
 UNIQUE(tenant,id),
 FOREIGN KEY(tenant,project,plan,revision) REFERENCES revisions(tenant,project,plan,revision),
 FOREIGN KEY(tenant,reporter) REFERENCES actors(tenant,actor),
 FOREIGN KEY(tenant,foreman) REFERENCES actors(tenant,actor),
 CHECK((state='assigned' AND acknowledged IS NULL) OR (state='acknowledged' AND acknowledged IS NOT NULL))
) STRICT;
CREATE TABLE IF NOT EXISTS audit (
 seq INTEGER PRIMARY KEY, tenant TEXT NOT NULL, issue INTEGER NOT NULL, actor TEXT NOT NULL,
 event TEXT NOT NULL CHECK(event IN ('assigned','acknowledged')),
 occurred TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(tenant,issue,event),
 FOREIGN KEY(tenant,issue) REFERENCES issues(tenant,id), FOREIGN KEY(tenant,actor) REFERENCES actors(tenant,actor)
) STRICT;
CREATE TABLE IF NOT EXISTS retries (
 tenant TEXT NOT NULL, actor TEXT NOT NULL, retry_key TEXT NOT NULL,
 request TEXT NOT NULL, issue INTEGER NOT NULL, PRIMARY KEY(tenant,actor,retry_key),
 FOREIGN KEY(tenant,actor) REFERENCES actors(tenant,actor), FOREIGN KEY(tenant,issue) REFERENCES issues(tenant,id)
) STRICT;
)sql";
constexpr auto fixtures=R"sql(
INSERT OR IGNORE INTO tenants VALUES ('demo-a'),('demo-b');
INSERT OR IGNORE INTO actors VALUES ('demo-a','a-inspector','inspector'),('demo-a','a-foreman','foreman'),
 ('demo-a','a-other-foreman','foreman'),('demo-a','a-viewer','viewer'),
 ('demo-b','b-inspector','inspector'),('demo-b','b-foreman','foreman');
INSERT OR IGNORE INTO revisions VALUES
 ('demo-a','torre','instalaciones','R3',0),('demo-a','torre','instalaciones','R4',1),
 ('demo-b','torre','instalaciones','R9',1),
 ('demo-a','torre','cubierta','R1',0);
)sql";

// The CLI is a local operator/test adapter, not a network authentication boundary.
// Tenant and role are resolved from provisioned identity records rather than input flags.
struct Actor {string tenant, id, role;};
void identifier(string_view s) {
    if(s.empty()||s.size()>64) throw Fault(2,"invalid_identifier");
    for(unsigned char c:s)
        if(!((c>='a'&&c<='z')||(c>='A'&&c<='Z')||(c>='0'&&c<='9')||c=='-'||c=='_'||c=='.'))
            throw Fault(2,"invalid_identifier");
}
void validate_summary(string_view s) {
    if(s.empty()||s.size()>1024||s.find_first_not_of(' ')==string_view::npos) throw Fault(2,"invalid_summary");
    // Validate UTF-8; reject ASCII controls, overlong sequences, surrogates and values above U+10FFFF.
    for(size_t i=0;i<s.size();) {
        const auto lead=static_cast<unsigned char>(s[i++]);
        if(lead<0x80){if(lead<0x20||lead==0x7f)throw Fault(2,"invalid_summary");continue;}
        unsigned remaining=0, code=0, minimum=0;
        if(lead>=0xc2&&lead<=0xdf){remaining=1;code=lead&0x1f;minimum=0x80;}
        else if(lead>=0xe0&&lead<=0xef){remaining=2;code=lead&0x0f;minimum=0x800;}
        else if(lead>=0xf0&&lead<=0xf4){remaining=3;code=lead&0x07;minimum=0x10000;}
        else throw Fault(2,"invalid_summary");
        if(s.size()-i<remaining) throw Fault(2,"invalid_summary");
        while(remaining--) {
            const auto c=static_cast<unsigned char>(s[i++]);
            if((c&0xc0)!=0x80)throw Fault(2,"invalid_summary");
            code=(code<<6)|(c&0x3f);
        }
        if(code<minimum||code>0x10ffff||(code>=0xd800&&code<=0xdfff)||(code>=0x80&&code<=0x9f)) throw Fault(2,"invalid_summary");
    }
}
Actor resolve(const Database& d,const string& id) {
    identifier(id);
    Statement q(d,"SELECT tenant,role FROM actors WHERE actor=?");
    q.text(1,id);
    if(!q.step()) throw Fault(3,"unknown_actor");
    return {q.get(0),id,q.get(1)};
}
void require(const Actor& actor,string_view role) {
    if(actor.role!=role)throw Fault(3,"role_forbidden");
}
string current_revision(const Database& d,const Actor& who,string_view project,string_view plan) {
    identifier(project);identifier(plan);
    Statement q(d,"SELECT revision FROM revisions WHERE tenant=? AND project=? AND plan=? AND approved=1");
    q.text(1,who.tenant);q.text(2,project);q.text(3,plan);
    if(!q.step())throw Fault(4,"approved_plan_not_found");
    return q.get(0);
}
string json(string_view s) {
    string out="\"";
    for(char ch:s) {
        if(ch=='"'||ch=='\\')out+='\\';
        if(ch=='\n'){out+="\\n";continue;}
        if(static_cast<unsigned char>(ch)<0x20)continue;
        out+=ch;
    }
    return out+'"';
}
string request_key(std::initializer_list<string_view> values) {
    string key;
    for(const auto& value:values){key+=std::to_string(value.size());key+=':';key+=value;}
    return key;
}
sqlite3_int64 replay(const Database& d,const Actor& a,string_view key,string_view request) {
    Statement q(d,"SELECT request,issue FROM retries WHERE tenant=? AND actor=? AND retry_key=?");
    q.text(1,a.tenant);q.text(2,a.id);q.text(3,key);
    if(!q.step())return 0;
    if(q.get(0)!=request)throw Fault(5,"retry_key_conflict");
    return q.number(1);
}
void record(const Database& d,const Actor& a,string_view key,string_view request,sqlite3_int64 id) {
    Statement q(d,"INSERT INTO retries(tenant,actor,retry_key,request,issue) VALUES (?,?,?,?,?)");
    q.text(1,a.tenant);q.text(2,a.id);q.text(3,key);q.text(4,request);q.num(5,id);q.step();
}
void audit(const Database& d,const Actor& a,sqlite3_int64 id,string_view event) {
    Statement q(d,"INSERT INTO audit(tenant,issue,actor,event) VALUES (?,?,?,?)");
    q.text(1,a.tenant);q.num(2,id);q.text(3,a.id);q.text(4,event);q.step();
}
struct Outcome {sqlite3_int64 id;bool replayed;};
Outcome intake(const Database& d,const Actor& a,string_view project,string_view plan,string_view rev,
               string_view responsible,string_view key,string_view summary) {
    require(a,"inspector");
    for(auto s:{project,plan,rev,responsible,key})identifier(s);
    validate_summary(summary);
    const auto request=request_key({"intake",project,plan,rev,responsible,summary});
    Transaction txn(d);
    if(const auto id=replay(d,a,key,request);id>0){txn.commit();return {id,true};}
    if(current_revision(d,a,project,plan)!=rev)throw Fault(5,"stale_plan");
    Statement find(d,"SELECT 1 FROM actors WHERE tenant=? AND actor=? AND role='foreman'");
    find.text(1,a.tenant);find.text(2,responsible);
    if(!find.step())throw Fault(4,"foreman_not_found");
    Statement write(d,R"sql(INSERT INTO issues(tenant,project,plan,revision,reporter,foreman,summary,state)
                 VALUES(?,?,?,?,?,?,?,'assigned'))sql");
    write.text(1,a.tenant);write.text(2,project);write.text(3,plan);write.text(4,rev);
    write.text(5,a.id);write.text(6,responsible);write.text(7,summary);write.step();
    const auto id=sqlite3_last_insert_rowid(d.db.get());
    audit(d,a,id,"assigned");
    record(d,a,key,request,id);
    txn.commit();return {id,false};
}
Outcome acknowledge(const Database& d,const Actor& a,sqlite3_int64 id,string_view key) {
    require(a,"foreman");identifier(key);
    const auto id_text=std::to_string(id);
    const auto request=request_key({"ack",id_text});
    Transaction txn(d);
    if(const auto saved=replay(d,a,key,request);saved>0){txn.commit();return {saved,true};}
    Statement find(d,"SELECT state FROM issues WHERE tenant=? AND id=? AND foreman=?");
    find.text(1,a.tenant);find.num(2,id);find.text(3,a.id);
    if(!find.step())throw Fault(4,"issue_not_found");
    if(find.get(0)=="acknowledged")throw Fault(5,"already_acknowledged");
    Statement touch(d,"UPDATE issues SET state='acknowledged',acknowledged=CURRENT_TIMESTAMP WHERE tenant=? AND id=?");
    touch.text(1,a.tenant);touch.num(2,id);touch.step();
    audit(d,a,id,"acknowledged");record(d,a,key,request,id);
    txn.commit();return {id,false};
}
void issue(const Database& d,const Actor& a,sqlite3_int64 id) {
    Statement q(d,R"sql(SELECT project,plan,revision,reporter,foreman,summary,state,created,
        acknowledged,(SELECT COUNT(*) FROM audit e WHERE e.tenant=i.tenant AND e.issue=i.id)
        FROM issues i WHERE tenant=? AND id=? AND (reporter=? OR foreman=?))sql");
    q.text(1,a.tenant);q.num(2,id);q.text(3,a.id);q.text(4,a.id);
    if(!q.step())throw Fault(4,"issue_not_found");
    std::cout<<"{\"issue\":"<<id<<",\"project\":"<<json(q.get(0))<<",\"plan\":"<<json(q.get(1))
      <<",\"revision\":"<<json(q.get(2))<<",\"reporter\":"<<json(q.get(3))
      <<",\"foreman\":"<<json(q.get(4))<<",\"summary\":"<<json(q.get(5))
      <<",\"state\":"<<json(q.get(6))<<",\"created\":"<<json(q.get(7))
      <<",\"acknowledged\":"<<(q.get(8).empty()?"null":json(q.get(8)))
      <<",\"audit_count\":"<<q.number(9)<<"}\n";
}
sqlite3_int64 issue_id(string_view s) {
    sqlite3_int64 id=0;
    const auto [end,ec]=std::from_chars(s.data(),s.data()+s.size(),id);
    if(s.empty()||ec!=std::errc{}||end!=s.data()+s.size()||id<=0)throw Fault(2,"invalid_issue_id");
    return id;
}
void result(const Outcome& out,string_view state) {
    std::cout<<"{\"issue\":"<<out.id<<",\"state\":"<<json(state)<<",\"replayed\":"<<(out.replayed?"true":"false")<<"}\n";
}
void usage() {
    std::cout<<"SENTRY local operator CLI (fixture identities, not authentication)\n"
             "sentry --db PATH init-fixture\n"
             "sentry --db PATH ACTOR plan PROJECT PLAN\n"
             "sentry --db PATH ACTOR intake PROJECT PLAN REVISION FOREMAN RETRY_KEY SUMMARY\n"
             "sentry --db PATH ACTOR ack ISSUE_ID RETRY_KEY\n"
             "sentry --db PATH ACTOR issue ISSUE_ID\n";
}
int main(int argc,char** argv) {
#ifndef _WIN32
    // Files created by the fixture are private to the OS user.
    ::umask(0077);
#endif
    try {
        if(argc==2&&string_view(argv[1])=="--help"){usage();return 0;}
        if(argc<4||string_view(argv[1])!="--db"||string_view(argv[2]).empty()||string_view(argv[2])==":memory:")
            throw Fault(2,"invalid_arguments");
        const string path=argv[2];
        if(argc==4&&string_view(argv[3])=="init-fixture"){
            if(std::filesystem::exists(path))throw Fault(5,"fixture_database_already_exists");
            Database d(path,true);Transaction txn(d);d.exec(schema);d.exec(fixtures);txn.commit();
            std::cout<<"{\"fixture\":true}\n";return 0;
        }
        if(argc<5)throw Fault(2,"invalid_arguments");
        const Database d(path,false);const Actor who=resolve(d,argv[3]);
        const string_view cmd=argv[4];
        if(cmd=="plan"&&argc==7){
            const auto revision=current_revision(d,who,argv[5],argv[6]);
            std::cout<<"{\"project\":"<<json(argv[5])<<",\"plan\":"<<json(argv[6])
                <<",\"revision\":"<<json(revision)<<"}\n";
        }else if(cmd=="intake"&&argc==11){
            result(intake(d,who,argv[5],argv[6],argv[7],argv[8],argv[9],argv[10]),"assigned");
        }else if(cmd=="ack"&&argc==7){
            result(acknowledge(d,who,issue_id(argv[5]),argv[6]),"acknowledged");
        }else if(cmd=="issue"&&argc==6){
            issue(d,who,issue_id(argv[5]));
        }else throw Fault(2,"invalid_arguments");
        return 0;
    }catch(const Fault& e){
        std::cerr<<"{\"error\":"<<json(e.what())<<"}\n";return e.status;
    }catch(const std::exception&){
        std::cerr<<"{\"error\":\"internal_error\"}\n";return 70;
    }
}
