import ezdxf
doc=ezdxf.new('R2010',units=4)
doc.modelspace().add_line((0,0),(5000,0))
doc.saveas('pasillo.dxf')
