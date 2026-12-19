"""Extract only ground-floor walls and slabs from the pinned design reference."""
import hashlib
import json
from pathlib import Path
import sys

import ifcopenshell
import ifcopenshell.geom

source = Path(sys.argv[1])
if hashlib.sha256(source.read_bytes()).hexdigest() != '2c3565ca1904f2aa61adab92024cf3755b2c5b21a498144d3094d7cb58cebec7':
    raise ValueError('Expected Schependomlaan design IFC')
model = ifcopenshell.open(str(source))
floor, = [s for s in model.by_type('IfcBuildingStorey') if s.Elevation == 0]
settings = ifcopenshell.geom.settings()
settings.set(settings.USE_WORLD_COORDS, True)
meshes = []
for relation in floor.ContainsElements:
    for item in relation.RelatedElements:
        if not (item.is_a('IfcWall') or item.is_a('IfcSlab')):
            continue
        shape = ifcopenshell.geom.create_shape(settings, item)
        geometry = shape.geometry
        if not geometry.faces:
            continue
        meshes.append(dict(id=item.GlobalId, kind='Muro' if item.is_a('IfcWall') else 'Losa',
                           v=[round(x*1000) for x in geometry.verts], f=geometry.faces))
assert len(meshes) == len({m['id'] for m in meshes}) == 383
out = Path(__file__).with_name('zone.json')
out.write_text(json.dumps(meshes, separators=(',', ':')))
print(len(meshes), out.stat().st_size, ifcopenshell.version)
