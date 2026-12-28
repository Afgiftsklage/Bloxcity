# stage.gags for the five chapters of "When your sister FAKES being sick" (gag kit, docs/upgrade/gags.md). Run from the repo root.
import json
LIE = [0.62, 0.42, -1.86]
MARKS = {"bean": [0.35, -1.1], "mom": [-0.25, -1.5], "dottie": [1.1, -1.6]}
def room(lie=True, blanket=True, extra=()):
    g = []
    if lie: g.append({"do": "lie", "who": "dottie", "pos": LIE} if lie is True else lie)
    if blanket: g.append({"prop": "blanket", "do": "place", "pos": [0.5, 0.46, -1.84], "w": 0.6, "h": 0.26})
    g += [{"prop": "table", "do": "place", "pos": [0.85, 0, -1.2], "w": 0.9, "d": 0.42, "h": 0.44},
          {"prop": "bell", "do": "place", "pos": [1.2, 0.44, -1.12]},
          {"prop": "broom", "do": "place", "pos": [-0.35, 0, -1.6]}, {"prop": "bucket", "do": "place", "pos": [-0.2, 0, -1.65]}, {"prop": "duster", "do": "place", "pos": [-0.05, 0, -1.65]}]
    return g + list(extra)
HEAD = {"on": "dottie", "head": True, "up": -0.1, "fwd": 0.12}
G = {
 "sick1": room(extra=[
  {"prop": "plate", "do": "place", "pos": [0.75, 0.44, -1.2]}, {"prop": "mug", "do": "place", "pos": [1.05, 0.44, -1.2], "color": "#c0563b"},
  {"prop": "broom", "do": "hold", "line": "L01", "at": 0, "dur": 2.2, "who": "bean", "hand": "L"},
  {"prop": "broom", "do": "place", "line": "L02", "at": 0.3, "pos": [-0.35, 0, -1.6]},
  {"do": "reach", "line": "L02", "at": 0.2, "dur": 0.7, "who": "dottie", "to": {"prop": "plate"}},
  {"prop": "bell", "do": "hold", "line": "L06", "at": 0, "dur": 1.6, "who": "dottie", "shake": 1},
  {"prop": "bell", "do": "place", "line": "L07", "at": 0, "pos": [1.2, 0.44, -1.12]},
  {"prop": "thermometer", "do": "hold", "line": "L07", "at": 0.2, "dur": 2.5, "who": "mom", "insert": True},
  {"prop": "thermometer", "do": "hold", "line": "L07", "at": 2.7, "who": "bean"},
  {"prop": "thermometer", "do": "place", "line": "L09", "at": 0, "pos": HEAD},
  {"prop": "thermometer", "do": "slide", "line": "L10", "at": -2.0, "dur": 0.6, "to": [1.05, 0.5, -1.2], "insert": True, "w": 0.5},
  {"prop": "thermometer", "do": "level", "line": "L10", "at": -1.3, "to": 1, "drip": True},
  {"prop": "thermometer", "do": "hold", "line": "L10", "at": 0, "who": "bean", "insert": True, "w": 0.45},
  {"prop": "bell", "do": "hold", "line": "L13", "at": 0, "dur": 1.2, "who": "dottie", "shake": 1},
  {"prop": "bell", "do": "place", "line": "L14", "at": 0, "pos": [1.2, 0.44, -1.12]},
  {"prop": "broom", "do": "hold", "line": "L13", "at": 0.5, "dur": 4, "who": "bean", "shake": 1},
  {"prop": "broom", "do": "place", "line": "L14", "at": 0.2, "pos": [-0.35, 0, -1.6]},
  {"prop": "duster", "do": "hold", "line": "L14", "at": 0.3, "dur": 2.5, "who": "bean", "shake": 1},
  {"prop": "duster", "do": "place", "line": "L15", "at": 0, "pos": [-0.05, 0, -1.65]},
  {"do": "pratfall", "line": "L15", "at": "s:l15", "who": "bean"}]),
 "sick2": room(extra=[
  {"prop": "mug", "do": "place", "pos": [1.05, 0.44, -1.2], "color": "#c0563b"},
  {"prop": "thermometer", "do": "level", "line": "L01", "at": 0, "dur": 0.01, "to": 1, "drip": True},
  {"prop": "thermometer", "do": "hold", "line": "L01", "at": 0, "dur": 4, "who": "bean", "insert": True, "w": 0.4},
  {"prop": "thermometer", "do": "level", "line": "L02", "at": -2.5, "to": 0.3, "drip": False},
  {"prop": "thermometer", "do": "slide", "line": "L02", "at": -1.8, "dur": 0.5, "to": [1.05, 0.5, -1.2]},
  {"prop": "thermometer", "do": "level", "line": "L02", "at": -1.2, "to": 1},
  {"prop": "thermometer", "do": "hold", "line": "L02", "at": 0, "who": "bean", "insert": True, "w": 0.45},
  {"prop": "mug", "do": "hold", "line": "L04", "at": 0, "dur": 6, "who": "bean", "hand": "L"},
  {"prop": "mug", "do": "hold", "line": "L08", "at": 0, "who": "mom", "insert": True},
  {"prop": "mug", "do": "hide", "line": "L10", "at": 0},
  {"prop": "bell", "do": "hold", "line": "L11", "at": 0, "who": "dottie", "shake": 1, "insert": True}]),
 "sick3": room(extra=[
  {"prop": "bowl", "do": "hold", "line": "L01", "at": 0, "dur": 9, "who": "bean", "both": True, "scoop": "#e8a33d"},
  {"prop": "thermometer", "do": "hold", "line": "L01", "at": 0, "dur": 1.5, "who": "dottie", "insert": True, "w": 0.5},
  {"prop": "thermometer", "do": "place", "line": "L02", "at": 0, "pos": [1.0, 0.47, -1.7]},
  {"prop": "bowl", "do": "place", "line": "L06", "at": -0.5, "pos": [0.95, 0.44, -1.2]},
  {"prop": "remote", "do": "hold", "line": "L06", "at": 0.5, "dur": 5, "who": "bean"},
  {"prop": "bell", "do": "shake", "line": "L09", "at": -0.4, "dur": 0.8, "insert": True},
  {"prop": "thermometer", "do": "slide", "line": "L10", "at": -1.6, "dur": 0.5, "to": [0.95, 0.5, -1.2], "insert": True, "w": 0.5},
  {"prop": "thermometer", "do": "level", "line": "L10", "at": -1.0, "to": 1},
  {"prop": "thermometer", "do": "hold", "line": "L12", "at": 0, "dur": 1.0, "who": "bean"},
  {"prop": "thermometer", "do": "place", "line": "L12", "at": 1.1, "pos": [0.2, 0.3, -1.3]},
  {"prop": "thermometer", "do": "place", "line": "L15", "at": 0.3, "pos": HEAD}]),
 "sick4": room(extra=[
  {"prop": "blanket2", "kind": "blanket", "do": "reveal", "line": "L01", "at": 0.2, "pos": [0.52, 0.5, -1.84], "w": 0.68, "h": 0.32, "color": "#e7a0b4"},
  {"prop": "thermometer", "do": "level", "line": "L01", "at": 0, "dur": 0.01, "to": 1},
  {"prop": "thermometer", "do": "place", "line": "L01", "at": 0, "pos": HEAD},
  {"prop": "remote", "do": "hold", "line": "L03", "at": 0, "dur": 2, "who": "bean"},
  {"prop": "duchess", "kind": "lib:cat", "do": "place", "line": "L04", "at": 1.0, "pos": [0.38, 0.62, -1.84], "scale": 0.55},
  {"prop": "thermometer", "do": "hold", "line": "L05", "at": 0, "dur": 2, "who": "bean", "insert": True, "w": 0.45},
  {"prop": "thermometer", "do": "place", "line": "L05", "at": 2.1, "pos": HEAD},
  {"prop": "broom", "do": "hold", "line": "L06", "at": -6, "dur": 5, "who": "bean", "shake": 1},
  {"prop": "broom", "do": "place", "line": "L06", "at": -0.8, "pos": [-0.35, 0, -1.6]},
  {"prop": "pizzabox", "do": "hold", "line": "L11", "at": -1.2, "dur": 1.0, "who": "mom", "both": True},
  {"prop": "pizzabox", "do": "place", "line": "L11", "at": 0, "pos": [1.1, 0.44, -1.32], "open": 1},
  {"prop": "slice", "do": "reveal", "line": "L12", "at": 0.5, "pos": {"on": "bean", "hand": "R"}},
  {"prop": "slice", "do": "hold", "line": "L12", "at": 0.8, "who": "bean", "insert": True, "w": 0.45},
  {"prop": "thermometer", "do": "level", "line": "L15", "at": "s:l15", "dur": 1.5, "to": 0.3}]),
 "sick5": room(lie=False, blanket=False, extra=[
  {"prop": "blanket2", "kind": "blanket", "do": "place", "pos": [0.52, 0.5, -1.84], "w": 0.68, "h": 0.32, "color": "#e7a0b4"},
  {"prop": "blanket2", "do": "throw", "line": "L01", "at": 0, "dur": 0.6, "h": 0.4, "to": [1.5, 0, -1.4], "insert": False},
  {"prop": "pizzabox", "do": "place", "pos": [1.1, 0.44, -1.32], "open": 1},
  {"prop": "thermometer", "do": "level", "line": "L01", "at": 0, "dur": 0.01, "to": 0.3},
  {"prop": "thermometer", "do": "hold", "line": "L02", "at": 0.3, "dur": 2.5, "who": "bean", "insert": True, "w": 0.45},
  {"prop": "thermometer", "do": "place", "line": "L03", "at": 0, "pos": [0.3, 0.44, -1.15]},
  {"do": "reach", "line": "L03", "at": 0.2, "dur": 1.2, "who": "bean", "to": {"prop": "broom"}},
  {"prop": "broom", "do": "hold", "line": "L05", "at": -2.5, "who": "dottie", "both": True},
  {"prop": "bucket", "do": "hold", "line": "L05", "at": -1.5, "who": "dottie", "hand": "L"},
  {"do": "lie", "who": "mom", "line": "L05", "at": -1.0, "pos": [0.55, 0.42, -1.86]},
  {"prop": "thermometer", "do": "hold", "line": "L05", "at": 0, "who": "mom"},
  {"prop": "thermometer", "do": "level", "line": "L05", "at": 0.5, "to": 1},
  {"prop": "bell", "do": "hold", "line": "L05", "at": 0.2, "who": "mom", "hand": "L", "shake": 1}]),
}
for ep, gags in G.items():
    p = f'episodes/{ep}/script.json'; d = json.load(open(p))
    d['stage']['gags'] = gags; d['stage']['marks'] = MARKS
    json.dump(d, open(p, 'w'), indent=1, ensure_ascii=False)
    print(ep, len(gags), 'gags')
