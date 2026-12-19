// Synthetic loopback adapter only. Production sign-in is intentionally unavailable.
#include <cstdio>
#include <cstring>
#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <winhttp.h>

struct Handle {
    HINTERNET value;
    ~Handle(){if(value) WinHttpCloseHandle(value);}
};
bool receive(char *buf, unsigned cap){
    Handle api{WinHttpOpen(L"SentryFixture/1", WINHTTP_ACCESS_TYPE_NO_PROXY,
                           WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS,0)};
    if(!api.value || !WinHttpSetTimeouts(api.value,3000,3000,3000,3000)) return false;
    Handle conn{WinHttpConnect(api.value,L"127.0.0.1",8197,0)};
    if(!conn.value) return false;
    Handle req{WinHttpOpenRequest(conn.value,L"GET",L"/mock/v1/current",nullptr,
                                 WINHTTP_NO_REFERER,WINHTTP_DEFAULT_ACCEPT_TYPES,0)};
    DWORD disable=WINHTTP_DISABLE_REDIRECTS | WINHTTP_DISABLE_AUTHENTICATION | WINHTTP_DISABLE_COOKIES;
    if(!req.value || !WinHttpSetOption(req.value,WINHTTP_OPTION_DISABLE_FEATURE,&disable,sizeof disable)
       || !WinHttpSendRequest(req.value,WINHTTP_NO_ADDITIONAL_HEADERS,0,nullptr,0,0,0)
       || !WinHttpReceiveResponse(req.value,nullptr)) return false;
    DWORD status=0,n=sizeof status;
    if(!WinHttpQueryHeaders(req.value,WINHTTP_QUERY_STATUS_CODE|WINHTTP_QUERY_FLAG_NUMBER,
                           nullptr,&status,&n,nullptr) || status!=200) return false;
    unsigned used=0;
    while(used<cap-1){
        DWORD got=0;
        if(!WinHttpReadData(req.value,buf+used,cap-1-used,&got))return false;
        if(!got){buf[used]=0;return used>0;}
        if(std::memchr(buf+used,0,got))return false;
        used+=got;
    }
    return false;
}
#endif
int main(int argc,char** argv){
    char body[256]={};
    if(argc!=2)return 2;
    if(std::strcmp(argv[1],"--fixture-stdin")==0){
        const auto count=std::fread(body,1,sizeof body,stdin);
        if(count>=sizeof body-1 || std::memchr(body,0,count) || std::ferror(stdin))return 3;
    }
#ifdef _WIN32
    else if(std::strcmp(argv[1],"--local-test")==0){
        if(!receive(body,sizeof body)){std::puts("Sin acceso o servicio no disponible");return 4;}
    }
#endif
    else return 2;
    char revision[6]={},evidence[24]={};
    int consumed=0;
    if(std::sscanf(body,"SENTRY1 norte EL-01 R%4[0123456789] %23[A-Z_] %n",
                   revision,evidence,&consumed)!=2 || !consumed || body[consumed] || revision[0]=='0'
                   || std::strcmp(evidence,"NO_LINKED_CAPTURE")!=0)return 3;
    std::printf("SENTRY | PRUEBA LOCAL | Norte | EL-01 | Plano vigente R%s\n",revision);
    std::puts("Sin captura vinculada. Sin autorizacion de trabajos.");
    return 0;
}
