# The present with no name as an ordinary present (see giftbox.py): prop_giftbox.glb, same node names, no teeth / eyes / tongue.
from library import giftbox

def build(k):
    k.BEVEL_SEGS = 2
    return giftbox._box(k, False, 'giftbox_plain', 'prop_giftbox.glb')
