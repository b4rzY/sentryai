"""Local synthetic site, fixed server-side memberships. No network identity claims."""
import hashlib
import io
import json
import math
import re
import sqlite3
from contextlib import closing

import ezdxf

# (tenant, site, role, responsible manager), never derived from a URL
MEMBERS = {
    'ana': ('a','norte','inspector','luz'),
    'luz': ('a','norte','manager','luz'),
    'leo': ('a','sur','manager','leo'),
    'sol': ('b','norte','manager','sol')
}
REV = re.compile(r'R[1-9][0-9]{0,3}')

def require(ok, message='Sin permiso'):
    if not ok:
        raise ValueError(message)

def export_info(text):
    require(isinstance(text,str) and 0<len(text)<=100000 and text.isascii(), 'DXF inválido')
    try:
        doc = ezdxf.read(io.StringIO(text))
        lines = list(doc.modelspace())
        require(doc.units in (4,6) and lines and len(lines)<=500)
        for entity in lines:
            require(entity.dxftype()=='LINE')
            for point in (entity.dxf.start, entity.dxf.end):
                require(point.z==0 and all(map(math.isfinite,point)))
    except Exception as error:
        raise ValueError('Se requiere DXF 2D de líneas en mm o m') from error
    return dict(unit={4:'mm',6:'m'}[doc.units], lines=len(lines),
                sha256=hashlib.sha256(text.encode()).hexdigest())

def init(db):
    db.executescript("""
    CREATE TABLE IF NOT EXISTS sites(
      tenant TEXT, site TEXT, state TEXT NOT NULL, PRIMARY KEY(tenant,site));
    CREATE TABLE IF NOT EXISTS history(
      tenant TEXT, site TEXT, actor TEXT, action TEXT, item TEXT,
      recorded TEXT DEFAULT CURRENT_TIMESTAMP);
    """)
    for tenant,site,_,_ in MEMBERS.values():
        db.execute('INSERT OR IGNORE INTO sites VALUES(?,?,?)',
                   (tenant,site,json.dumps(dict(current='R4',alerts=[],findings=[],plans={}))))
    db.commit()

def apply(db, actor, action, data):
    require(actor in MEMBERS)
    tenant,site,role,manager = MEMBERS[actor]
    scope = (tenant,site)
    with db:
        db.execute('BEGIN IMMEDIATE')
        row = db.execute('SELECT state FROM sites WHERE tenant=? AND site=?',scope).fetchone()
        require(row)
        s = json.loads(row[0])
        alerts, findings = s['alerts'], s['findings']
        status = ''
        item = data.get('id','')
        if action=='open':
            rev = data.get('revision')
            require(isinstance(rev,str) and REV.fullmatch(rev),'Revisión desconocida')
            item = rev
            if rev==s['current']:
                status='Plano vigente'
            elif rev=='R3':
                status='Plano obsoleto · requiere revisión antes de continuar'
                item = f'EL-01/{rev}/{s["current"]}'
                if not any(a['id']==item for a in alerts):
                    alerts.append(dict(id=item,manager=manager,ack=False))
            else:
                status='Revisión desconocida · requiere revisión antes de continuar'
        elif action=='ack':
            require(actor==manager)
            alert=next((a for a in alerts if a['id']==item and a['manager']==actor),None)
            require(alert)
            alert['ack']=True
        elif action=='finding':
            phase=data.get('phase')
            require(phase in ['Antes','Durante'],'Etapa inválida')
            item=str(len(findings)+1)
            findings.append(dict(id=item,manager=manager,phase=phase,revision=s['current'],
                description='Canalización del pasillo · evidencia insuficiente',state='Hallazgo'))
        elif action in ('request','correct','review'):
            found=next((f for f in findings if f['id']==item),None)
            require(found)
            prior,after,allowed={
              'request':(('Hallazgo','En reinspección'),'Corrección solicitada','manager'),
              'correct':(('Corrección solicitada',),'Corrección registrada','inspector'),
              'review':(('Corrección registrada',),'En reinspección','manager')
            }[action]
            require(role==allowed and found['state'] in prior)
            if action=='correct':
                note=data.get('note')
                require(isinstance(note,str) and 0<len(note.strip())<=300,'Describe la corrección')
                found['note']=note
            found['state']=after
        elif action=='register':
            require(role=='manager')
            item=data.get('revision')
            require(isinstance(item,str) and REV.fullmatch(item) and int(item[1:])>4
                    and item not in s['plans'],'Revisión inválida o duplicada')
            origin=data.get('origin')
            require(isinstance(origin,str) and 0<len(origin.strip())<=80,'Falta origen')
            info=export_info(data.get('text'))
            s['plans'][item]=dict(info,id='EL-01',origin=origin,scale='1:1',state='Pendiente de aprobación')
        else:
            require(action=='read')
        if action!='read':
            db.execute('UPDATE sites SET state=? WHERE tenant=? AND site=?',(json.dumps(s),*scope))
            db.execute('INSERT INTO history(tenant,site,actor,action,item) VALUES(?,?,?,?,?)',
                       (*scope,actor,action,item))
        return dict(s,alerts=alerts if actor==manager else [],site=site,role=role,status=status,manager=manager)
