# Gate asset: the standard hinged door every set reuses.
# door_std.glb: DoorStd_Root (floor, centre of opening, facing +z) > frame, DoorStd_Pivot (hinge) > panel + knobs,
# plus DoorStd_Stub (dark space behind).  Open it in three.js with obj('DoorStd_Pivot').rotation.y = -rad(105) * open.
def build(k):
    c = k.new_collection('door_std')
    k.door_unit('DoorStd_', (0, 0, 0), color='#7FB7BE')
    return [(c, 'door_std.glb')]
