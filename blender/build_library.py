# Bloxcity set & prop library builder.
#   headless:  blender -b --python blender/build_library.py -- door kitchen      (no names = everything)
#   in an open Blender (what the Mac sessions do):
#       import os, sys; os.environ['BT_ROOT'] = '<repo or kit folder>'; sys.argv = ['x', '--', 'door']
#       exec(open(os.environ['BT_ROOT'] + '/blender/build_library.py').read())
# Each asset lives in blender/library/<name>.py with build(kit) -> list of (collection, filename).
# GLBs land in web/public/models/lib/ (or $BT_OUT).  Timings are printed and returned in `result`.
import os, sys, time, importlib
ROOT = os.environ.get('BT_ROOT') or os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
sys.path.insert(0, os.path.join(ROOT, 'blender'))
import kit; importlib.reload(kit)
<<<<<<< HEAD
ORDER = ['town', 'townspeople', 'town_props', 'door', 'kitchen', 'bedroom', 'presents', 'frontyard', 'wearables', 'hallway', 'props', 'creatures', 'shadow_monster', 'inflatable_santa', 'puppy', 'bathroom', 'livingroom']
=======
ORDER = ['town', 'townspeople', 'town_props', 'door', 'kitchen', 'bedroom', 'presents', 'frontyard', 'wearables', 'hallway', 'props', 'creatures', 'shadow_monster', 'inflatable_santa', 'giftbox', 'giftbox_plain', 'gravity']
>>>>>>> origin/claude/project-thread-f450bh
names = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
names = names or [n for n in ORDER if os.path.exists(os.path.join(ROOT, 'blender', 'library', n + '.py'))]
result = {'built': [], 'seconds': {}}
for n in names:
    t0 = time.time()
    mod = importlib.import_module('library.' + n); importlib.reload(mod)
    kit.fresh_scene('BTLib_' + n)
    for coll, fname in mod.build(kit):
        result['built'].append(kit.export(coll, fname))
    result['seconds'][n] = round(time.time() - t0, 1)
    print('built', n, 'in', result['seconds'][n], 's')
