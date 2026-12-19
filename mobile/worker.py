"""Offline worker contract. Site and grants come from a trusted server registry."""
from dataclasses import dataclass
from pathlib import Path
import re
import sys

@dataclass(frozen=True)
class Grant:
    tenant: str
    site: str
    folder: Path
    consent: bool
    approved: bool

def execute(scope, capture_id, registry, runtime, runner):
    grant=registry.get(capture_id)
    if not grant or (grant.tenant,grant.site)!=scope or not grant.consent or not grant.approved:
        raise PermissionError('Captura no autorizada')
    if not re.fullmatch('[A-Za-z0-9_-]{1,60}',capture_id):
        raise ValueError('Identificador inválido')
    folder=grant.folder.resolve(strict=True)
    frames=list(folder.iterdir())
    if len(frames)<2 or any(f.is_symlink() or not f.is_file() or
                           f.suffix.lower() not in ('.jpg','.png') for f in frames):
        raise ValueError('Secuencia inválida')
    if not all(runtime.get(k) is True for k in ('cuda','licenses','offline','isolated')):
        raise RuntimeError('Entorno no habilitado')
    root=runtime['root'].resolve(strict=True)
    model=runtime['model'].resolve(strict=True)
    if not model.is_file() or not (root/'demo.py').is_file():
        raise ValueError('Falta instalación')
    args=[sys.executable,'demo.py','--model_path',str(model),'--image_folder',str(folder)]
    # Injected supervisor must isolate ports, deny external traffic and enforce timeouts.
    handle=runner(args,cwd=root)
    return {'capture':capture_id,'status':'iniciado' if handle.poll() is None else 'error',
            'metric':False,'engine':'LingBot-Map'}
