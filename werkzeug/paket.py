# Schreibt ein eigenes Modell-Paket a/<name>.json, das loadPack() in js/gl.js lesen kann.
import base64, json, math, struct, zlib
class Netz:                                  # Punkte in Metern, x Osten, y Norden, z oben
    def __init__(self): self.v, self.t = [], []
    def flaeche(self, ecken, n, mat, licht=255):   # ebenes Vieleck, von außen gesehen gegen den Uhrzeigersinn
        a = len(self.v); self.v += [(*p, n, mat, licht) for p in ecken]
        self.t += [(mat, a, a + i, a + i + 1) for i in range(1, len(ecken) - 1)]
    def quader(self, m, h, mat, licht=255):        # Mitte, halbe Kanten
        for ax in range(3):
            for s in (-1, 1):
                u, w = (ax + 1) % 3, (ax + 2) % 3; n = [0, 0, 0]; n[ax] = s; E = []
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))[::s]:
                    p = [0, 0, 0]; p[ax] = m[ax] + s * h[ax]; p[u] = m[u] + a * h[u]; p[w] = m[w] + b * h[w]; E.append(tuple(p))
                self.flaeche(E, n, mat, licht)
def okta(n):                                 # Normale in zwei Bytes
    l = sum(map(abs, n)); x, y = n[0] / l, n[1] / l
    if n[2] < 0: x, y = (1 - abs(y)) * math.copysign(1, x), (1 - abs(x)) * math.copysign(1, y)
    return round(x * 127), round(y * 127)
def packe(name, netze, info=None):
    V = b''; I = b''; mesh = {}
    for k, q in netze.items():               # höchstens 65535 Punkte je Netz, Glas (Material 2) kommt ans Ende
        s = max(abs(c) for p in q.v for c in p[:3]) * 1.0001; T = sorted(q.t, key=lambda t: t[0] == 2)
        mesh[k] = dict(v=len(V), n=len(q.v), i=len(I), c=3 * len(T), o=3 * sum(t[0] != 2 for t in T), s=s)
        V += b''.join(struct.pack('<3h2b4B', *(round(c / s * 32767) for c in p[:3]), *okta(p[3]), p[5], p[4], 0, 0) for p in q.v)
        I += b''.join(struct.pack('<3H', *t[1:]) for t in T)
    for m in mesh.values(): m['i'] += len(V)
    roh = V + I; kopf = dict(mesh=mesh, info=info or {}, _z=dict(n=len(roh), g=[], r=[[0, len(roh)]])); kopf = json.dumps(kopf).encode()
    raw = kopf + roh; aus = dict(z=1, h=len(kopf), n=len(raw), b64=base64.b64encode(zlib.compress(raw, 9)).decode())
    open(f'a/{name}.json', 'w').write(json.dumps(aus, separators=(',', ':')))
if __name__ == '__main__':                   # Beispiel: ein kleiner Kiosk
    k = Netz(); k.quader((0, 0, .5), (1.2, .8, .5), 48); k.quader((0, 0, 2.5), (1.5, 1.1, .08), 31)
    for x in (-1.1, 1.1):
        for y in (-.7, .7): k.quader((x, y, 1.7), (.05, .05, .75), 8)
    k.quader((0, .75, 1.7), (1.05, .01, .72), 2); packe('kiosk', dict(kiosk=k))
