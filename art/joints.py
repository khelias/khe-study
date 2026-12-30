"""Bodies with joints. An animal's head is the one its own script draws, face, ears and antlers and all; the trunk, legs
and tail are built anew in every frame from the measures below, so that a foot stays where it is put and the clay never
tears. `Body.pose` takes one moment: how far it sits, where in its stride it is, where it looks (art/README.md)."""

import json
import math
import os
from dataclasses import dataclass, replace

import bmesh
import bpy
from mathutils import Matrix, Vector

import alive
import scenery
from alive import MOUTH, NECK, SIDE, head
from scenery import black, feather, fin, fur, limb, smooth
from kit import ball, mat, sc, tube

TAU = 2 * math.pi
LEGS = {"hl": (1, 0), "fl": (1, 1), "hr": (-1, 0), "fr": (-1, 1)}  # side, and 1 for a front one


@dataclass
class Tail:
    """links from the root out: their radii, how long each is, and how each bends up against the one before it"""

    colour: str | None = None  # the coat's own when left out
    radii: tuple = (0.02, 0.018, 0.012)
    link: float = 0.02
    lift: float = -0.4
    bend: tuple = ()
    sit_lift: float = -0.1
    side: float = 1.1  # how far round it lies when its owner sits
    tip: tuple | None = None  # the colour of its end and how many links that is
    flat: bool = False
    smooth: bool = False


@dataclass
class Build:
    """in the drawing's own measures: 0.32 is a sitting animal with its ears"""

    leg: float = 0.105  # how high the trunk hangs
    long: float = 0.13  # from the chest to the hips
    chest: float = 0.052
    rump: float = 0.05
    limb: float = 1.0  # how thick the legs are
    foot: float = 0.0205
    apart: float = 0.036
    neck: tuple = (0.022, 0.036)  # where the head sits, forward of the chest and over it
    withers: float = 0.0  # a hump over the shoulders
    coat: str | None = None  # the trunk's, when the head has another
    belly: str | None = None
    sock: str | None = None  # the colour of the feet, and from where down the shin
    sock_from: float = 0.42
    gait: str = "walk"
    stride: float = 0.1  # how far a foot goes over the ground while it stands
    lift: float = 0.028
    upright: bool = False  # sits up with its hands at its chest, as a squirrel does
    sit: float = 0.8  # how steep its back is as it sits, in radians
    tail: Tail | None = None
    bib: bool = False  # the light colour on the throat alone
    throat: float = 0.66  # how much of the chest is light
    mane: str | None = None  # bristles along the back
    spots: tuple | None = None  # their colour and size
    stripes: bool = False  # a wild piglet's
    skin: str | None = None  # what it glides on, folded along its sides


def melt(parts, m, par, voxel=0.0042, soft=9, name="clay"):
    """balls, each with its own turn, melted into one soft shape"""
    bm = bmesh.new()
    for at, r, scale, turn in parts:
        one = bmesh.new()
        bmesh.ops.create_uvsphere(one, u_segments=20, v_segments=12, radius=r)
        one.transform(Matrix.Translation(at) @ (turn.to_4x4() if turn else Matrix()) @ Matrix.Diagonal((*scale, 1)))
        me = bpy.data.meshes.new("one")
        one.to_mesh(me)
        one.free()
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    o = fin(bm, m, name, par, (0, 0, 0), (0, 0, 0), smooth=True)
    a = o.modifiers.new("melt", "REMESH")
    a.mode, a.voxel_size, a.use_smooth_shade = "VOXEL", voxel, True
    b = o.modifiers.new("soft", "SMOOTH")
    b.iterations, b.factor = soft, 0.6
    return o


def first_root():
    return next(o for o in sc.collection.objects if o.type == "EMPTY" and not o.parent and not o.name.startswith("mirror"))


def drawn(draw):
    """draws it, but for its clay, whose balls are given back with their materials"""
    names, calls = getattr(draw, "home", draw.__globals__), []
    own = names["clay"]
    names["clay"] = lambda parts, m, par, voxel=0.0045: calls.append((parts, m))
    try:
        draw()
    finally:
        names["clay"] = own
    return calls


def hang(o, par, local):
    o.parent, o.matrix_parent_inverse, o.matrix_basis = par, Matrix(), local


class Face:
    """what an animal's own drawing gives the joints: its eyes with their lights, and a mouth that opens"""

    def __init__(self):
        self.eyes, self.lights, self.mouth, self.made = [], [], None, []

    def _eye(self, o, local):
        m = o.data.materials[0]
        if m == black or m in alive.YOLK:
            self.eyes.append((o, local))
        elif m.name.split(".")[0] == alive.LIGHT:
            self.lights.append(o)

    def _open(self, par, at, scale):
        self.mouth_at, self.mouth_scale = at, scale
        self.mouth = ball(mat("a83a34", 0.6), 1, (0, 0, 0), par, scale, n=20)

    def _face(self, w):
        for o, home in self.eyes:
            o.matrix_basis = home @ Matrix.Diagonal((1, 1, 1 - 0.88 * w["blink"], 1))
        for o in self.lights:
            o.hide_render = w["blink"] > 0.45
        if self.mouth:
            k = max(w["call"], w.get("jaw", 0.0))  # it chews without a call's breath
            self.mouth.hide_render = k < 0.05
            self.mouth.matrix_basis = Matrix.Translation(self.mouth_at) @ Matrix.Diagonal((1, 1, max(0.05, k), 1))


def wipe(made):
    """what the last moment drew goes, its data too, or a long run fills the memory"""
    for o in made:
        data = o.data
        bpy.data.objects.remove(o)
        (bpy.data.curves if isinstance(data, bpy.types.Curve) else bpy.data.meshes).remove(data)
    made.clear()


def run(a, b, r0, r1, n=7):
    """`limb`'s balls, as `melt` takes them, so close that none shows as a rib or a bead"""
    n = max(n, math.ceil((Vector(b) - Vector(a)).length / (0.22 * min(r0, r1))) + 1)
    return [(Vector(at), r, scale, None) for at, r, scale in limb(a, b, r0, r1, n)]


def middle(a, c, l0, l1, way, out=0.0):
    """the knee of a leg from `a` to `c`; `way` 1 bends it forward, `out` to the side"""
    d = c - a
    far = min(max(d.length, 1e-5), (l0 + l1) * 0.995)
    u = d.normalized()
    k = (l0 * l0 - l1 * l1 + far * far) / (2 * far)
    n = Vector((out, -way, 0))
    n = (n - u * n.dot(u)).normalized()
    return a + u * k + n * math.sqrt(max(0.0, l0 * l0 - k * k))


# --- how the feet go. A leg stands for a share of the cycle and swings for the rest; `at` is when it comes down.
GAITS = {
    # the hind foot of a side first, then its front one, then the other side's: three feet are always down
    "walk": dict(stands=0.64, at={"hl": 0.0, "fl": 0.25, "hr": 0.5, "fr": 0.75}),
    # the legs across from one another together
    "trot": dict(stands=0.5, at={"fl": 0.0, "hr": 0.0, "fr": 0.5, "hl": 0.5}),
    # both hind feet, a leap, both front ones, and the hind ones past them
    "bound": dict(stands=0.3, at={"hl": 0.0, "hr": 0.03, "fl": 0.46, "fr": 0.52}),
    # on its hind legs, with its hands full
    "upright": dict(stands=0.52, at={"hl": 0.0, "hr": 0.5, "fl": 0.5, "fr": 0.0}),
    # a bird's two
    "strut": dict(stands=0.6, at={"r": 0.0, "l": 0.5}),
}


def ground(b):
    """how far a cycle takes a Build or a Shell, in the drawing's measures; no foot may slide on the way"""
    g = GAITS[b.gait]
    far = b.stride / g["stands"] / CYCLE
    for k in range(CYCLE):
        now, then = feet(b, k / CYCLE), feet(b, (k + 1) / CYCLE)
        for leg, at in g["at"].items():
            stood = (k / CYCLE - at) % 1 + 1 / CYCLE < g["stands"]
            assert not stood or abs(now[leg][0] - then[leg][0] - far) < 1e-6 and not now[leg][1], (b.gait, leg, k)
    return b.stride / g["stands"]


def feet(b, p):
    """of each leg: how far forward of its own place, and how high, at the share `p` of the cycle; none goes as it stands"""
    g, out = GAITS[b.gait], {}
    for leg, at in g["at"].items():
        q, stands = ((p or 0) - at) % 1, g["stands"]
        if p is None:
            out[leg] = (0.0, 0.0)
        elif q < stands:
            out[leg] = (b.stride * (0.5 - q / stands), 0.0)
        else:
            u = (q - stands) / (1 - stands)
            # It leaves the ground at the ground's own speed, hurries over the middle and is let down.
            over = u * u * (3 - 2 * u) * 0.65 + u * 0.35
            out[leg] = (b.stride * (over - 0.5), b.lift * math.sin(math.pi * u**0.8))
    return out


def trunk(b: Build, p):
    """height, pitch (nose up), length and sway of the trunk at `p`"""
    if b.gait == "bound":
        leap, gather = max(0.0, math.sin(math.pi * (p - 0.2) / 0.36)) if 0.2 < p < 0.56 else 0.0, max(0.0, math.sin(math.pi * (p - 0.74) / 0.3)) if p > 0.74 else 0.0
        return b.lift * (0.95 * leap + 0.35 * gather) - 0.007, 0.2 * math.cos(TAU * (p - 0.27)), 1 + 0.13 * math.cos(TAU * (p - 0.38)), 0.0
    if b.gait == "trot":
        return 0.0075 * math.cos(2 * TAU * p + 0.35), 0.03 * math.sin(2 * TAU * p + 0.6), 1.0, math.sin(TAU * p)
    return 0.0045 * math.cos(2 * TAU * (p - 0.12)), 0.022 * math.sin(2 * TAU * p), 1.0, math.sin(TAU * (p + 0.1))


REST = dict(sit=1.0, p=None, look=0.0, nod=0.0, tilt=0.0, blink=0.0, call=0.0, back=0.0, swish=0.0, crouch=0.0, hands=None, raised=0.0, tall=0.0, dangle=0.0, bow=0.0, jaw=0.0)


class Body(Face):
    """draws `name` once to take its head, then stands, sits and walks on joints of its own"""

    def __init__(self, name, draw, build, young=False):
        super().__init__()
        self.name, self.b, self.young = name, build, young
        self.pivot = Vector((0, -NECK.get(name, (0.012, 0.15))[0], NECK.get(name, (0.012, 0.15))[1]))
        self.crown = []
        self._take_head(draw)
        self.home_turn = self.root.rotation_euler[2]
        self.root.rotation_euler = (0, 0, 0)

    def _of_head(self, at):
        x, y, z = at
        behind = y > 0.045 or (abs(x) > 0.1 and y > 0.014)  # its tail or its mane
        return not behind and head(self.name, -y, z) > 0.5

    def _take_head(self, draw):
        coats = [(kept, m) for parts, m in drawn(draw) if (kept := [q for q in parts if self._of_head(q[0])])]
        self.root = first_root()
        self.size = self.root.scale[0]
        bpy.context.view_layer.update()
        self.head = scenery.group(par=self.root)
        inv = self.root.matrix_world.inverted()
        self.coat = None
        for o in [c for c in self.root.children_recursive if c.type in ("MESH", "CURVE")]:
            box = [inv @ o.matrix_world @ Vector(c) for c in o.bound_box]
            mid = sum(box, Vector()) / 8
            if not self._of_head(mid):
                bpy.data.objects.remove(o)
                continue
            local = Matrix.Translation(-self.pivot) @ inv @ o.matrix_world
            hang(o, self.head, local)
            self._eye(o, local)
        first = max(coats, key=lambda c: sum(q[1] for q in c[0]))
        for parts, m in coats:
            at_home = [(Vector(a) - self.pivot, r, s, None) for a, r, s in parts]
            if (parts, m) == first and not self.b.coat:
                self.coat, self.crown = m, at_home
            else:
                hang(melt(at_home, m, self.root, voxel=0.0045, soft=10, name="face"), self.head, Matrix())
        if self.b.coat:
            self.coat = fur(self.b.coat)
        if self.name in MOUTH:
            at, r = MOUTH[self.name]
            self._open(self.head, Vector(at) - self.pivot, r)

    def pose(self, turn=None, **what):
        """one moment. `sit` 1 is seated; `p` is the share of the stride, or none as it stands"""
        w, b = {**REST, **what}, self.b
        wipe(self.made)
        self.root.rotation_euler = (0, 0, self.home_turn if turn is None else turn)
        s, p = w["sit"], w["p"]
        go = p is not None
        dz, pitch, long, sway = trunk(b, p) if go else (0.0, 0.0, 1.0, 0.0)
        steps = feet(b, p)
        dz -= w["crouch"] * 0.35 * b.leg
        half = b.long / 2
        # Sitting: the hips go down to the ground and the chest rises over its front feet.
        steep = s * b.sit
        tall = w["tall"]  # sits up, but on its feet
        low = Vector((0, half * 0.55 * (1 - tall), b.rump * 0.96 + tall * (b.leg * 0.72 - b.foot + dz)))
        hips = Vector((0, half * long, b.leg + dz)).lerp(low, s)
        # To eat from the ground it lets its chest down between its front legs.
        way = pitch * (1 - s) + steep - w["bow"] * math.asin(min(0.75, 0.42 * b.leg / b.long)) * (1 - s)
        spine = Vector((0, -math.cos(way), math.sin(way)))
        chest = hips + spine * b.long * long * (1 - 0.08 * s)
        up = Vector((0, math.sin(way), math.cos(way)))
        # A trunk that sits is a pear.
        body = [(chest, b.chest * (1 - 0.05 * s), (0.97, 1, 1.02), None), (hips, b.rump * (1 + 0.14 * s), (1 + 0.05 * s, 1, 1), None)]
        body += run(chest, hips, b.chest * 0.93, b.rump * (0.94 + 0.12 * s), 7)
        if b.withers:
            body += [(chest + up * b.withers - spine * 0.012, b.chest * 0.72, (0.85, 1.25, 1), None)]
        socks, thighs, l0 = [], [], b.leg * 0.44
        for leg, (side, front) in LEGS.items():
            f, h = steps[leg]
            r = b.limb
            x = side * b.apart
            if front:
                joint = chest + Vector((x * 0.92, 0, 0)) - up * b.chest * 0.33
                sat = Vector((side * b.apart * 0.86, chest.y - 0.012, b.foot * 1.0))
                foot = Vector((x, -half - f, b.foot + h)).lerp(sat, s)
                if b.upright:
                    foot = Vector((x, -half - f, b.foot + h)).lerp(chest + Vector((side * 0.024, -b.chest * 1.12, -b.chest * 0.32)), s)
                if w["raised"]:
                    neck = self._neck(chest, spine, up, dz, s) - self.pivot
                    paw = neck + Vector(scenery.PAWS[w["hands"]][side > 0])
                    k = w["raised"]
                    # Up past its cheeks, not through them.
                    foot = foot.lerp(paw, k) + Vector((side * 0.05, -0.02, 0)) * math.sin(math.pi * k)
                    self.paw = paw
                    joint = joint.lerp(neck + Vector((side * 0.044, -0.008, 0.132)), k)
                reach = max(1.0, (foot - joint).length / (2 * l0) * 1.01)
                knee = middle(joint, foot, l0 * reach, l0 * reach, -1, side * 0.5 * s * b.upright)
                thick = 0.027 * r
            else:
                joint = hips + Vector((x * (0.95 + 0.25 * s), 0, 0)) - up * b.rump * 0.33 * (1 - s) - spine * -0.01 * s
                sat = Vector((side * (b.apart + 0.02), hips.y - b.rump * 1.25, b.foot * 0.95)).lerp(Vector((x * 1.1, hips.y - 0.012 - f, b.foot + h)), tall)
                sat += Vector((0, 0.02 - side * 0.012, -0.022 - side * 0.006)) * w["dangle"]
                foot = Vector((x, half - f, b.foot + h)).lerp(sat, s)
                reach = max(1.0, (foot - joint).length / (2 * l0) * 1.01)
                knee = middle(joint, foot, l0 * reach, l0 * reach * 1.03, 1, side * 0.9 * s)
                thick = (0.033 + 0.006 * s) * r
                thighs.append((side, joint, knee, thick))
            thin = 0.0185 * r
            body += run(joint, knee, thick, thin, 6)
            cut = b.sock_from if b.sock else 1.0
            body += run(knee, knee.lerp(foot, min(1, cut + 0.05)), thin, 0.0168 * r, 5)
            tip = Matrix.Rotation(0.75 * min(1.0, h / 0.03), 3, "X")
            paw = [(foot + tip @ Vector((0, -b.foot * 0.5, -b.foot * 0.3)), b.foot, (0.98, 1.4, 0.68), tip)]
            if b.sock:
                socks.append(run(knee.lerp(foot, cut), foot, 0.0185 * r, 0.0175 * r, 5) + paw)
            else:
                body += paw
        # The head leads and stays calmer than the trunk.
        base = self._neck(chest, spine, up, dz, s)
        side = 0.6 * math.sin(TAU * p) * 0.05 if go and b.gait != "bound" else 0.0
        turned = Matrix.Rotation(w["look"] + side, 4, "Z") @ Matrix.Rotation(-(w["nod"] + 0.35 * pitch * (1 - s)), 4, "X") @ Matrix.Rotation(w["tilt"], 4, "Y")
        grown = 1.24 if self.young else 1.0
        H = Matrix.Translation(base) @ turned @ Matrix.Scale(grown, 4)
        self.head.matrix_basis = H
        q = turned.to_3x3()
        body += [(H @ at, r * grown, scale, q) for at, r, scale, _ in self.crown]
        body += run(chest + up * b.chest * 0.2, H @ Vector((0, 0.004, 0.024)), b.chest * 0.8, 0.044 * grown, 6)
        self._face(w)
        self._tail(w, hips, spine, up, body, p if go else None)
        self.made.append(melt(body, self.coat, self.root))
        self.made += [melt(one, mat(b.sock, 0.75), self.root) for one in socks]
        if b.belly:
            low = [(chest + spine * b.chest * (0.5 - 0.1 * s) - up * b.chest * 0.12 * (1 - s), b.chest * b.throat, (0.9, 0.85, 1.2), None)]
            low += run(chest - up * b.chest * 0.44 * (1 - 0.35 * s) + spine * 0.012 * s - up * 0.004 * s, hips - up * b.rump * 0.42, b.chest * b.throat, b.rump * 0.68, 12)
            self.made.append(melt(low[:1] if b.bib else low, mat(b.belly, 0.8), self.root))
        if b.mane:
            ridge = [(chest.lerp(hips, k / 8 - 0.12) + up * (b.chest * (1.0 - 0.02 * k) + b.withers * max(0, 1 - k / 5)), 0.0165, (0.55, 1.15, 1.25), None) for k in range(8)]
            self.made.append(melt(ridge, self.coat, self.root))
        if b.stripes:
            for a in (0.28, 0.75, 1.2, 1.65, 2.05):  # the last two are what one sees of a sitting one
                for side in (-1, 1):
                    line = []
                    for k in range(12):
                        y = k / 11 * 1.1 - 0.05
                        wide = b.chest + (b.rump * (1 + 0.14 * s) - b.chest) * min(1, max(0, y))
                        line.append((chest.lerp(hips, y) + (Vector((side * math.sin(a), 0, 0)) + up * math.cos(a)) * wide * 0.97, 0.0085, (1, 1, 1), None))
                    self.made.append(melt(line, mat("f0d9a8", 0.8), self.root, voxel=0.0035, soft=4))
        if b.spots:
            colour, r = b.spots
            for side in (-1, 1):
                at = [(0.05, 0.5), (0.3, 0.75), (0.55, 0.45), (0.8, 0.8), (1.0, 0.4), (0.18, 1.2), (0.45, 1.25), (0.72, 1.3), (1.05, 1.15), (0.1, 1.75), (0.38, 1.9)]
                spots = []
                for y, a in at:
                    out = Vector((side * math.sin(a), 0, 0)) + up * math.cos(a)
                    spots.append((chest.lerp(hips, y) + out * (b.chest + (b.rump - b.chest) * y) * 0.985, out))
                # On its thighs, which are what one sees of a sitting one from the front.
                _, joint, knee, thick = next(t for t in thighs if t[0] == side)
                for y, front in ((0.12, 0.1), (0.4, 0.7), (0.66, 0.25), (0.92, 0.55)):
                    out = Vector((side, -front, 0.35)).lerp(Vector((side * (0.55 - front), -1, 0.9 - front)), s).normalized()
                    spots.append((joint.lerp(knee, y) + out * thick * (1 - 0.4 * y) * 0.97, out))
                for k, (where, out) in enumerate(spots):
                    one = ball(mat(colour, 0.75), 1, tuple(where), self.root, (r, r * (1.5 if k % 2 else 1.1), r * 0.3), n=12)
                    one.rotation_euler = out.to_track_quat("Z", "Y").to_euler()
                    self.made.append(one)
        if b.skin:
            for side in (-1, 1):
                fold = run(chest + Vector((side * (b.chest + 0.008), -0.008, -0.012)), hips + Vector((side * (b.rump + 0.014 * s), -0.012 * s, -0.012)), 0.0145, 0.0185, 8)
                self.made.append(melt(fold, fur(b.skin), self.root))

    def _neck(self, chest, spine, up, dz, s):
        """where the head sits"""
        fwd, over = self.b.neck
        return chest + spine * fwd * (1 - 0.75 * s) + up * over * (1 - 0.35 * s) + Vector((0, 0, -0.4 * dz * (1 - s)))

    def _tail(self, w, hips, spine, up, body, p):
        t = self.b.tail
        if not t:
            return
        s, links = w["sit"], []
        at = hips - spine * self.b.rump * 0.72 + up * self.b.rump * 0.3 * (1 - s)
        if s > 0.5:
            at.z = max(at.z, t.radii[0] * 1.1)
        rise = t.lift + (t.sit_lift - t.lift) * s
        for i, r in enumerate(t.radii):
            # Each link is a little later than the one before it.
            late = i * 0.055
            if p is not None:
                wag, bob = 0.26 * math.sin(TAU * (p - late)), 0.07 * math.cos(2 * TAU * (p - late))
                if self.b.gait == "bound":
                    wag, bob = 0.0, -0.32 * math.cos(TAU * (p - 0.27 - late))
            else:
                wag, bob = 0.35 * w["swish"] * math.sin(1.2 + 0.5 * i), 0.06 * w["swish"] * i
            round_ = s * t.side * min(1.0, 0.35 + 0.25 * i) + wag * (0.35 + 0.16 * i)
            rise += t.bend[i] if i < len(t.bend) else 0.0
            a = rise + bob
            links.append((at.copy(), r))
            step = Vector((math.sin(round_) * math.cos(a), math.cos(round_) * math.cos(a), math.sin(a))) * t.link
            at = at + step
            at.z = max(at.z, r * 0.95)
        colour = self.coat if t.colour is None else (mat(t.colour, 0.6) if t.smooth else fur(t.colour))
        fine = lambda ls: [q for (a, r), (c, e) in zip(ls, ls[1:]) for q in run(a, c, r, e, 4)]
        voxel = min(0.0042, 0.42 * min(t.radii))
        cut = len(links) - (t.tip[1] if t.tip else 0)
        if t.flat:
            (a, r), (c, _) = links[0], links[-1]
            one = ball(colour, 1, tuple(a.lerp(c, 0.62)), self.root, (r * 1.9, (c - a).length * 0.62, r * 0.42), n=30)
            # It lies on its edge beside a sitting one, or nobody would see that it is broad.
            one.rotation_euler = ((c - a).to_track_quat("Y", "Z").to_matrix() @ Matrix.Rotation(0.95 * s, 3, "Y")).to_euler()
            self.made.append(one)
            return
        if t.colour is None:
            body += fine(links[:cut])
        else:
            self.made.append(melt(fine(links[:cut]), colour, self.root, voxel=voxel, soft=5))
        if t.tip:
            over = [(links[cut - 1][0], links[cut - 1][1] * 0.97), *links[cut:]]
            self.made.append(melt(fine(over), mat(t.tip[0], 0.8), self.root, soft=6))


@dataclass
class Shell:
    """an animal whose own drawn trunk stays as it is, on new legs: birds, the hedgehog, the mole"""

    legs: str | None = "bird"  # two of a bird, four short ones, or none
    hip: tuple = (0.03, 0.0, 0.07)  # a bird's: to the side, back, and high
    shank: str = "e9a12c"
    thin: float = 0.0058
    toe: float = 0.034
    web: bool = False
    stride: float = 0.07
    lift: float = 0.03
    rock: float = 0.1  # how far it leans over the leg it stands on
    nods: float = 0.0  # a hen's head stays behind, and then catches up
    wide: float = 1.0  # how far round it can look
    low: float = 0.03  # what lies wholly under this is its old feet
    shoulder: float = 0.135  # how high its wings hang

    @property
    def gait(self):
        return "walk" if self.legs == "four" else "strut"


@dataclass
class Flight:
    """how a bird looks in the air: the colours of its feathers, and measures that go with `span`, its longest one"""

    long: str
    short: str
    bar: str | None = None  # two of the long ones
    tail: str | None = None
    span: float = 0.2
    lean: float = 0.95  # how far it lies down from how it sits
    trail: float = 0.1  # its tail
    behind: float = 0.055  # where that begins
    high: float = 0.03
    legs: float = 0.0  # those too long to draw in

    def __post_init__(self):
        self.bar, self.tail = self.bar or self.long, self.tail or self.long


def beat(p):
    """how far down its wings are: down fast and up slowly, and the bird rises on the way down"""
    return (1 - math.cos(math.pi * p / 0.42)) / 2 if p < 0.42 else (1 + math.cos(math.pi * (p - 0.42) / 0.58)) / 2


FLIGHTS = {
    "owl": Flight("6d4629", "8a5f3c", bar="b98a58", span=0.23, lean=0.8, trail=0.07),
    "woodpecker": Flight("23232b", "23232b", bar="f7f1e4"),
    "tit": Flight("6f8aa0", "7f8f4a", bar="fbf7ec", span=0.17),
    "bullfinch": Flight("1f2027", "8b94a3", bar="fbf7ec", span=0.18),
    "raven": Flight("20222b", "1a1c26", span=0.25, trail=0.13),
    "jay": Flight("26242a", "2f8fe0", bar="fbf5ea", span=0.21, trail=0.12),
    "cuckoo": Flight("6b7482", "8d97a5", tail="4a4d57", trail=0.15),
    "crossbill": Flight("5a4238", "7a5a48", span=0.18),
    "crane": Flight("2a2c33", "a9adb4", bar="a9adb4", tail="6e727b", span=0.29, lean=1.0, trail=0.08, behind=0.075, legs=0.2),
}


class Bird(Face):
    """keeps the trunk, head and wings as they were drawn, and moves them against one another"""

    def __init__(self, name, draw, build, young=False):
        super().__init__()
        self.name, self.b, self.young = name, build, young
        self.side = name in SIDE
        nf, nz = NECK.get(name, (0.012, 0.15))
        self.pivot = Vector((0, -nf, nz))
        calls = drawn(draw)
        self.root = first_root()
        self.home_turn = self.root.rotation_euler[2] - (math.pi / 2 if self.side else 0)
        self.root.rotation_euler = (0, 0, 0)
        bpy.context.view_layer.update()
        inv = self.root.matrix_world.inverted()
        # Those built facing the side are turned to face as the others do.
        self.face = Matrix.Rotation(math.pi / 2, 4, "Z") if self.side else Matrix()
        self.trunk, self.head = scenery.group(par=self.root), scenery.group(par=self.root)
        self.wings = {s: scenery.group(par=self.trunk) for s in (-1, 1)}
        self.soft = []
        for o in [c for c in self.root.children_recursive if c.type in ("MESH", "CURVE")]:
            local = self.face @ inv @ o.matrix_world
            box = [local @ Vector(c) for c in o.bound_box]
            mid = sum(box, Vector()) / 8
            if build.legs and max(v.z for v in box) < build.low or (build.legs == "bird" and self._old_leg(o, box)):
                bpy.data.objects.remove(o)
                continue
            if self._head(mid):
                local = Matrix.Translation(-self.pivot) @ local
                hang(o, self.head, local)
                self._eye(o, local)
            else:
                self._to_trunk(o, local, mid)
        for parts, m in calls:
            at = [(self.face @ Vector(a), r, (sc_[1], sc_[0], sc_[2]) if self.side else sc_) for a, r, sc_ in parts]
            up = [q for q in at if self._head(q[0])]
            low = [q for q in at if not self._head(q[0]) and not (build.legs and q[0].z + q[1] * q[2][2] < build.low + 0.004)]
            mid = sum((q[0] for q in at), Vector()) / len(at)
            if up and low:
                self.soft.append((low, up, m))
            elif up:
                o = melt([(a - self.pivot, r, k, None) for a, r, k in up], m, self.root, voxel=0.0045, soft=10, name="face")
                hang(o, self.head, Matrix())
            elif low:
                o = melt([(a, r, k, None) for a, r, k in low], m, self.root, voxel=0.0045, soft=10, name="part")
                self._to_trunk(o, Matrix(), mid)
        if name in MOUTH:
            at, r = MOUTH[name]
            self._open(self.head, self.face @ Vector(at) - self.pivot, (r[1], r[0], r[2]) if self.side else r)

    def _old_leg(self, o, box):
        """a thin upright shank or its toes"""
        size = [max(v[i] for v in box) - min(v[i] for v in box) for i in range(3)]
        return o.type == "CURVE" and max(v.z for v in box) < self.b.hip[2] + 0.02 and min(size[:2]) < 0.03 and min(v.z for v in box) < 0.02

    def _head(self, at):
        if at.y > 0.045:
            return False
        return head(self.name, -at.y, at.z) > 0.5

    def _to_trunk(self, o, local, mid):
        if self.b.legs == "bird" and abs(mid.x) > 0.045 and mid.z > 0.04:
            side = 1 if mid.x > 0 else -1
            hang(o, self.wings[side], Matrix.Translation(-self._shoulder(side)) @ local)
        else:
            hang(o, self.trunk, local)

    def _shoulder(self, side):
        return Vector((side * 0.052, -0.02, self.b.shoulder))

    def pose(self, turn=None, **what):
        w, b = {**REST, **what}, self.b
        wipe(self.made)
        self.root.rotation_euler = (0, 0, self.home_turn if turn is None else turn)
        if w.get("fly"):
            return self._fly(w["p"])
        p, call = w["p"], w["call"]
        go = p is not None
        roll = yaw = rise = 0.0
        if go:
            roll, yaw = b.rock * math.sin(TAU * (p - 0.05)), 0.1 * math.cos(TAU * p)
            rise = 0.006 * math.cos(2 * TAU * (p - 0.3)) - 0.002
            if b.legs == "four":
                roll, yaw, rise = roll * 0.5, 0.06 * math.sin(TAU * p), rise * 0.6
        tall = 1 + 0.045 * call - 0.05 * w["crouch"]
        T = Matrix.Translation((0, 0, rise)) @ Matrix.Rotation(yaw + 0.22 * w["look"] * (b.legs != "bird"), 4, "Z") @ Matrix.Rotation(roll, 4, "Y") @ Matrix.Rotation(-0.1 * call - w["nod"] * 0.15 + w["bow"] * (0.85 if b.legs == "bird" else 0.12), 4, "X") @ Matrix.Diagonal((1 / math.sqrt(tall), 1 / math.sqrt(tall), tall, 1))
        self.trunk.matrix_basis = T
        for side, wing in self.wings.items():
            out = 0.5 * call + 0.12 * w["swish"] * math.sin(2.2 * side) + (0.05 * abs(math.sin(TAU * p)) if go else 0)
            wing.matrix_basis = Matrix.Translation(self._shoulder(side)) @ Matrix.Rotation(-side * out, 4, "Y")
        # The head keeps level over the trunk; a hen's waits for the body and then goes on.
        thrust = b.nods * (((2 * p) % 1) - 0.5 if ((2 * p) % 1) < 0.72 else 0.22 - ((2 * p % 1) - 0.72) * 2.57) if go else 0.0
        at = T @ self.pivot + Vector((0, thrust, 0.012 * call))
        turned = Matrix.Rotation(w["look"] * b.wide, 4, "Z") @ Matrix.Rotation(-(w["nod"] + 0.3 * call), 4, "X") @ Matrix.Rotation(w["tilt"] + roll * 0.25, 4, "Y")
        grown = 1.24 if self.young else 1.0
        H = Matrix.Translation(at) @ turned @ Matrix.Scale(grown, 4)
        self.head.matrix_basis = H
        self._melds(T, H, turned, grown)
        self._face(w)
        if b.legs == "bird":
            self._legs(p if go else None, T)
        elif b.legs == "four":
            self._paws(p if go else None, T)

    def _melds(self, T, H, turned, grown):
        """what the trunk and the head share, melted anew"""
        for low, up, m in self.soft:
            parts = [(T @ a, r, k, T.to_3x3().normalized()) for a, r, k in low]
            parts += [(H @ (a - self.pivot), r * grown, k, turned.to_3x3()) for a, r, k in up]
            near = min(((a, c) for a in low for c in up), key=lambda q: (q[0][0] - q[1][0]).length)
            (a, r, _), (c, e, _) = near
            parts += run(T @ a, H @ (c - self.pivot), r * 0.86, e * 0.86, 6)
            self.made.append(melt(parts, m, self.root, voxel=0.0045))

    def _fly(self, p):
        """on its belly, its head level and its feet drawn in; its feathers are laid anew for every height of its wings"""
        f = FLIGHTS[self.name]
        rise = 1 - 1.7 * beat(p)
        mid = Vector((0, 0.01, self.b.shoulder - 0.03))
        T = Matrix.Translation(mid + Vector((0, 0, f.high + 0.012 * math.sin(TAU * p)))) @ Matrix.Rotation(f.lean, 4, "X") @ Matrix.Translation(-mid)
        self.trunk.matrix_basis = T
        for wing in self.wings.values():
            wing.matrix_basis = Matrix.Scale(0.001, 4)
        turned = Matrix.Rotation(-0.05, 4, "X")
        self.head.matrix_basis = Matrix.Translation(T @ self.pivot) @ turned
        self._melds(T, self.head.matrix_basis, turned, 1.0)
        back, long, k = T @ mid, f.span, f.span / 0.2
        colours = {c: mat(c, 0.45, coat=0.4) for c in (f.long, f.short, f.bar, f.tail)}
        for i in (-1, 1, 0):
            root = back + Vector((i * 0.012, f.behind, -0.004))
            self.made.append(feather(self.root, root, root + Vector((i * 0.03, f.trail, -0.01 + 0.004 * (i == 0))), 0.024, (0, 0.2, 1), colours[f.tail]))
        for s in (-1, 1):
            flat = (s * math.sin(1.2 * rise + 0.2), 0, -math.cos(1.2 * rise + 0.2))
            # The long ones first, then the short ones over them near the shoulder.
            for count, sweep, wide, out, up, kinds in (
                (7, 0.15, 0.03, (0.08, 0.02), (0.2, 0.11), (f.long,) * 2 + (f.bar,) * 2 + (f.long,) * 3),
                (5, 0.085, 0.027, (0.045, 0.01), (0.108, 0.055), (f.short,) * 5),
            ):
                for n in range(count):
                    spread = n / (count - 1)
                    root = back + Vector((s * 0.042, -0.035 + 0.075 * k * spread, 0.022))
                    far, high = out[0] - out[1] * spread, up[0] - up[1] * spread
                    a = math.atan2(high, far) * rise
                    reach = math.hypot(far, high) * k
                    tip = root + Vector((s * reach * math.cos(a), (0.02 + sweep * spread) * k, reach * math.sin(a)))
                    self.made.append(feather(self.root, root, tip, wide * k**0.5, flat, colours[kinds[n]]))
        if f.legs:
            for s in (-1, 1):
                hip = back + Vector((s * 0.022, 0.05, -0.045))
                self.made.append(tube([tuple(hip), tuple(hip + Vector((0, f.legs * 0.55, -0.004))), tuple(hip + Vector((0, f.legs, -0.014)))], self.b.thin, mat(self.b.shank, 0.55), self.root, smooth=False))

    def _legs(self, p, T):
        b, m = self.b, mat(self.b.shank, 0.55)
        x, y, z = b.hip
        steps = feet(b, p)
        for side, leg in ((-1, "r"), (1, "l")):
            f, h = steps[leg]
            hip = T @ Vector((side * x, y, z))
            foot = Vector((side * x, y - 0.004 - f, 0.007 + h))
            half = max((hip - foot).length * 0.5, z * 0.5) * 1.02
            knee = middle(hip, foot, half, half, -1)
            curl = 0.9 * min(1.0, h / 0.02)
            self.made.append(tube([tuple(hip), tuple(knee), tuple(foot)], b.thin, m, self.root, smooth=False))
            lay = Matrix.Rotation(curl, 3, "X")
            if b.web:
                one = ball(m, 1, tuple(foot + lay @ Vector((0, -b.toe * 0.55, 0.0))), self.root, (0.024, b.toe, 0.0068), n=16)
                one.rotation_euler = lay.to_euler()
                self.made.append(one)
                continue
            for k in (-1, 0, 1):
                tip = foot + lay @ Vector((k * b.toe * 0.42, -b.toe, -0.002))
                self.made.append(tube([tuple(foot), tuple(tip)], b.thin * 0.8, m, self.root, smooth=False))

    def _paws(self, p, T):
        b, m, parts = self.b, mat(self.b.shank, 0.8, bump=0.3, scale=120), []
        x, y, z = b.hip
        steps = feet(b, p)
        for leg, (side, front) in LEGS.items():
            f, h = steps[leg]
            place = -y if front else y + 0.03
            foot = Vector((side * x, place - f, 0.014 + h))
            parts += run(T @ Vector((side * x * 0.9, place, z)), foot, 0.02, 0.016, 5) + [(foot + Vector((0, -0.01, -0.003)), 0.019, (0.95, 1.4, 0.65), None)]
        self.made.append(melt(parts, m, self.root))


STUB = Tail(radii=(0.016, 0.013, 0.008), link=0.013, lift=-0.9, sit_lift=-0.3, side=0.3)
BRUSH = (0.016, 0.022, 0.030, 0.037, 0.041, 0.038, 0.029, 0.017)
HARE = dict(
    leg=0.092, long=0.118, chest=0.045, rump=0.058, limb=0.86, foot=0.0195, apart=0.034, neck=(0.02, 0.03), belly="fbf3e6",
    gait="bound", stride=0.1, lift=0.05, upright=True, sit=0.95,
)
MOOSE = dict(
    leg=0.182, long=0.146, chest=0.06, rump=0.05, limb=0.84, foot=0.0185, apart=0.035, neck=(0.034, 0.036), withers=0.032, throat=0.5,
    belly="b7a08a", sock="b7a08a", sock_from=0.2, gait="walk", stride=0.12, lift=0.04, sit=0.78, tail=STUB,
)
STOAT = dict(
    leg=0.062, long=0.15, chest=0.038, rump=0.04, limb=0.72, foot=0.0155, apart=0.028, neck=(0.02, 0.036),
    gait="bound", stride=0.09, lift=0.04, upright=True, sit=1.12,
)
BUILDS = {
    "squirrel": Build(
        leg=0.08, long=0.108, chest=0.048, rump=0.058, limb=0.78, foot=0.0185, apart=0.034, neck=(0.02, 0.028), belly="fbe6c6",
        gait="bound", stride=0.11, lift=0.05, upright=True, sit=1.02,
        tail=Tail(None, (0.03, 0.043, 0.055, 0.063, 0.066, 0.062, 0.05, 0.034), 0.041, 0.25, (0.1, 0.12, -0.05, -0.2, -0.2, 0.25, 0.3), 1.2, 0.5, ("fbe6c6", 1)),
    ),
    "fox": Build(
        leg=0.128, long=0.142, limb=0.9, foot=0.0185, belly="fff4e2", sock="3a2018", sock_from=0.5, gait="trot", stride=0.1, lift=0.036, sit=0.86,
        tail=Tail(None, BRUSH, 0.0265, -0.62, (0, 0.02, 0.06, 0.12, 0.17, 0.2, 0.2), 0.0, 1.35, ("fff4e2", 3)),
    ),
    "wolf": Build(
        leg=0.13, long=0.14, chest=0.057, belly="e9e4d8", gait="trot", stride=0.11, lift=0.036, sit=0.86,
        tail=Tail(None, (0.02, 0.026, 0.032, 0.036, 0.034, 0.027, 0.017), 0.0265, -0.75, (0, 0.05, 0.05, 0.05), -0.05, 1.3, ("4a4a52", 2)),
    ),
    "lynx": Build(
        leg=0.128, long=0.13, chest=0.053, rump=0.053, belly="fbf1df", foot=0.0235, limb=1.08, gait="walk", stride=0.115, lift=0.032, sit=0.92,
        tail=Tail(None, (0.018, 0.019, 0.02, 0.02), 0.018, 0.2, (), 0.1, 1.0, ("2f211a", 2)),
        spots=("2f211a", 0.0085),
    ),
    "bear": Build(
        leg=0.108, long=0.14, chest=0.066, rump=0.07, limb=1.32, foot=0.026, apart=0.043, neck=(0.026, 0.032), withers=0.022, belly="d9aa74",
        gait="walk", stride=0.1, lift=0.028, sit=0.95, tail=STUB,
    ),
    "boar": Build(
        leg=0.094, long=0.145, chest=0.07, rump=0.056, limb=0.95, foot=0.0185, apart=0.038, neck=(0.03, 0.02), withers=0.026,
        sock="2f2621", sock_from=0.5, belly="7a6353", gait="trot", stride=0.08, lift=0.026, sit=0.7, mane="4d3d33",
        tail=Tail("4d3d33", (0.0062, 0.0056, 0.0056, 0.0075), 0.017, 0.2, (-0.5, -0.5, -0.4), 0.0, 1.0),
    ),
    "moose": Build(**MOOSE),
    "moose-bare": Build(**MOOSE),
    "red-deer": Build(
        leg=0.17, long=0.14, chest=0.053, rump=0.05, limb=0.8, foot=0.0175, apart=0.033, neck=(0.03, 0.06), belly="e6cda9",
        sock="7d4427", sock_from=0.45, gait="walk", stride=0.12, lift=0.038, sit=0.82, tail=STUB,
    ),
    "roe-deer": Build(
        leg=0.152, long=0.125, chest=0.048, rump=0.049, limb=0.76, foot=0.0165, apart=0.032, neck=(0.026, 0.056), belly="e8dccb",
        gait="walk", stride=0.105, lift=0.036, sit=0.85, tail=Tail("fbf3e6", (0.018, 0.016), 0.012, -0.5, (), -0.1, 0.3),
    ),
    "beaver": Build(
        leg=0.076, long=0.12, chest=0.058, rump=0.072, limb=1.0, foot=0.022, apart=0.044, neck=(0.024, 0.028), belly="c79a6b",
        gait="walk", stride=0.062, lift=0.02, upright=True, sit=0.95,
        tail=Tail("3f2c24", (0.024, 0.024, 0.024, 0.024, 0.024), 0.034, -0.3, (0.08,), -0.02, 1.15, flat=True),
    ),
    "badger": Build(
        leg=0.08, long=0.14, chest=0.058, rump=0.066, limb=1.05, foot=0.021, apart=0.042, neck=(0.028, 0.026), belly="26262b", sock="26262b", coat="8a8b8f",
        sock_from=0.0, gait="walk", stride=0.07, lift=0.022, sit=0.86, tail=Tail("b5b4b4", (0.022, 0.021, 0.013), 0.018, -0.6, (), -0.05, 0.8),
    ),
    "raccoon-dog": Build(
        leg=0.09, long=0.13, chest=0.06, rump=0.062, limb=0.95, foot=0.019, apart=0.038, neck=(0.024, 0.03), belly="2f2723", sock="2f2723",
        sock_from=0.0, gait="trot", stride=0.075, lift=0.025, sit=0.88,
        tail=Tail(None, (0.024, 0.032, 0.037, 0.036, 0.026), 0.022, -0.6, (0.05, 0.05), 0.0, 1.2),
    ),
    "otter": Build(
        leg=0.068, long=0.165, chest=0.047, rump=0.051, limb=0.86, foot=0.019, apart=0.036, neck=(0.026, 0.036), belly="d9c3a4",
        gait="bound", stride=0.095, lift=0.036, upright=True, sit=1.08,
        tail=Tail(None, (0.034, 0.031, 0.027, 0.023, 0.018, 0.013, 0.009), 0.026, -0.35, (0.06, 0.08, 0.08), -0.05, 1.2),
    ),
    "marten": Build(
        leg=0.086, long=0.14, chest=0.042, rump=0.046, limb=0.85, foot=0.0195, apart=0.031, neck=(0.022, 0.036), belly="f3cf7e",
        gait="bound", stride=0.1, lift=0.05, upright=True, sit=1.05, bib=True,
        tail=Tail("523019", (0.02, 0.027, 0.032, 0.034, 0.032, 0.026, 0.016), 0.024, -0.1, (0.05, 0.05), 0.0, 1.3),
    ),
    "stoat": Build(**STOAT, belly="fbf3e2", tail=Tail(None, (0.012, 0.0125, 0.0125, 0.0135, 0.014, 0.0095), 0.021, 0.0, (0.05, 0.05), 0.0, 1.3, ("1f1b1a", 2))),
    "stoat-white": Build(**STOAT, tail=Tail(None, (0.012, 0.0125, 0.0125, 0.0135, 0.014, 0.0095), 0.021, 0.0, (0.05, 0.05), 0.0, 1.3, ("1f1b1a", 2))),
    "hare": Build(**HARE, tail=Tail("fbf3e6", (0.028, 0.022), 0.012, 0.4, (), 0.3, 0.2)),
    "hare-brown": Build(**HARE, tail=Tail("fbf3e6", (0.028, 0.022), 0.012, 0.4, (), 0.3, 0.2)),
    "rabbit": Build(**{**HARE, "leg": 0.08, "long": 0.105}, tail=Tail("fbf3e6", (0.03, 0.023), 0.012, 0.4, (), 0.3, 0.2)),
    "mouse": Build(
        leg=0.066, long=0.092, chest=0.05, rump=0.056, limb=0.66, foot=0.015, apart=0.034, neck=(0.016, 0.026),
        belly="f3efe8", sock="f0b3a0", sock_from=0.75, gait="trot", stride=0.06, lift=0.018, upright=True, sit=0.98,
        tail=Tail("d99a8c", (0.0095, 0.009, 0.0085, 0.008, 0.0075, 0.007, 0.0065, 0.006, 0.0055), 0.024, 0.1, (0, 0, 0.1, 0.14, 0.14, 0.1, 0, -0.1), -0.05, 1.5, smooth=True),
    ),
    "flying-squirrel": Build(
        leg=0.072, long=0.1, chest=0.047, rump=0.054, limb=0.76, foot=0.0165, apart=0.034, neck=(0.018, 0.028), belly="fbf7ee", skin="8b9097",
        gait="bound", stride=0.085, lift=0.04, upright=True, sit=1.0,
        tail=Tail(None, (0.024, 0.029, 0.031, 0.031, 0.03, 0.028, 0.02), 0.024, 0.35, (0.1, 0.1, 0.05), 0.5, 1.5),
    ),
}
class Frog(Face):
    """a trunk with its wide mouth and high eyes, on folded legs that throw it forward"""

    GROUND, STANDS = 0.27, 0.42

    def __init__(self, draw):
        super().__init__()
        calls = drawn(draw)
        self.root = first_root()
        self.home_turn = self.root.rotation_euler[2]
        self.root.rotation_euler = (0, 0, 0)
        bpy.context.view_layer.update()
        inv = self.root.matrix_world.inverted()
        self.trunk = scenery.group(par=self.root)
        for o in [c for c in self.root.children_recursive if c.type in ("MESH", "CURVE")]:
            local = inv @ o.matrix_world
            hang(o, self.trunk, local)
            self._eye(o, local)
        (parts, self.coat), (belly, light) = calls
        self.parts = [(Vector(a), r, k) for a, r, k in parts if r > 0.05 or a[2] > 0.17]
        o = melt([(Vector(a), r, k, None) for a, r, k in belly], light, self.root, voxel=0.0045, soft=10, name="face")
        hang(o, self.trunk, Matrix())
        at, scale = MOUTH["frog"]
        self._open(self.trunk, Vector(at), scale)

    def pose(self, turn=None, **what):
        w = {**REST, **what}
        wipe(self.made)
        self.root.rotation_euler = (0, 0, self.home_turn if turn is None else turn)
        p, call = w["p"], w["call"]
        fwd = rise = pitch = air = 0.0
        long = 1.0
        if p is not None:
            half = self.GROUND * self.STANDS / 2
            q = p % 1
            if q < self.STANDS:
                fwd = half - self.GROUND * q
                rise = -0.022 * smooth(0, 0.08, q) * (1 - smooth(0.1, 0.22, q)) - 0.018 * smooth(0.2, 0.33, q) * (1 - smooth(0.36, 0.42, q))
                pitch = -0.1 * (1 - smooth(0, 0.14, q)) + 0.3 * smooth(0.3, 0.42, q)
            else:
                air = (q - self.STANDS) / (1 - self.STANDS)
                fwd = half * (2 * air - 1)
                rise = 0.1 * 4 * air * (1 - air)
                pitch = 0.3 - 0.4 * air
                long = 1 + 0.12 * math.sin(math.pi * air)
        puff = 1 + 0.06 * call
        T = Matrix.Translation((0, -fwd, rise - 0.012 * w["crouch"])) @ Matrix.Rotation(w["look"] * 0.55, 4, "Z") @ Matrix.Rotation(-pitch - 0.16 * call - w["nod"] * (1 - 0.5 * w["bow"]), 4, "X") @ Matrix.Rotation(w["tilt"] * 0.6, 4, "Y") @ Matrix.Diagonal((1 / math.sqrt(long) * (1 + 0.03 * call), long, puff / math.sqrt(long), 1))
        self.trunk.matrix_basis = T
        body = [(T @ a, r, k, T.to_3x3().normalized()) for a, r, k in self.parts]
        ground = -fwd if p is not None and air == 0 else None
        for s in (-1, 1):
            # Thigh and shin are folded beside it; in the air they trail behind, and come under it to land.
            hip = T @ Vector((s * 0.068, 0.018, 0.05))
            home = Vector((s * 0.102, -0.05 + (ground or 0.0), 0.012))
            if air:
                back = smooth(0, 0.18, air) * (1 - smooth(0.5, 0.95, air))
                trail = T @ Vector((s * 0.05, 0.17, 0.0))
                under = Vector((s * 0.1, -fwd - 0.05, max(0.012, 0.012 + rise * 0.55)))
                home = under.lerp(trail, back)
            knee = middle(hip, home, max(0.072, (home - hip).length * 0.52), max(0.066, (home - hip).length * 0.52), 1, s * 1.5)
            body += run(hip, knee, 0.034, 0.022, 7) + run(knee, home, 0.021, 0.012, 6)
            flat = Matrix.Rotation(0.9 * air * (1 - air) * 4, 3, "X")
            for k in (-1, 0, 1):
                body.append((home + flat @ Vector((k * 0.016, -0.024, -0.004)), 0.0098, (1, 1.7, 0.7), flat))
            shoulder = T @ Vector((s * 0.046, -0.056, 0.07))
            hand = Vector((s * 0.052, -0.088 + (ground or 0.0), 0.011))
            if air:
                tuck = math.sin(math.pi * min(1, air * 1.05))
                hand = Vector((s * 0.052, -fwd - 0.088, 0.011 + rise)).lerp(T @ Vector((s * 0.06, -0.03, 0.035)), tuck * 0.7)
                hand.z = max(0.011, hand.z - rise * smooth(0.7, 1, air))
            body += run(shoulder, hand, 0.0165, 0.0125, 6)
            body += [(hand + Vector((k * 0.012, -0.01, -0.002)), 0.0075, (1, 1.5, 0.7), None) for k in (-1, 0, 1)]
        self.made.append(melt(body, self.coat, self.root))
        self._face(w)


class Soft:
    """small ones without legs to speak of: their whole mesh bends (alive.py); a snake has no lids to blink with"""

    def __init__(self, name, draw):
        draw()
        self.name = name
        self.root = first_root()
        self.home_turn = self.root.rotation_euler[2]
        self.tip = self.root.rotation_euler[0]
        self.size, self.at = self.root.scale[0], self.root.location.copy()
        self.root.rotation_euler = (0, 0, 0)
        parts = self.parts = alive.bake(name, self.root)
        self.root = bpy.data.objects.new("soft", None)
        sc.collection.objects.link(self.root)
        self.root.scale, self.root.location = (self.size,) * 3, self.at
        for q in parts:
            sc.collection.objects.link(q["o"])
            q["o"].parent = self.root

    def pose(self, turn=None, **what):
        w = {**REST, **what}
        if self.name == "adder":
            w["blink"] = 0
        self.root.rotation_euler = (self.tip, 0, self.home_turn if turn is None else turn)
        for q in self.parts:
            alive.bend(self.name, q, w)


class Flap:
    """the magpie in the air: its feathers are laid anew for every height of its wings"""

    def __init__(self, draw):
        self.draw, self.root = draw, None

    def pose(self, turn=None, p=0.0, **_):
        if self.root:
            wipe([o for o in self.root.children_recursive if o.data])
            for o in [*self.root.children_recursive, self.root]:
                bpy.data.objects.remove(o)
        self.draw(1 - 1.75 * beat(p))()
        self.root = first_root()
        self.root.location.z += 0.012 * math.sin(TAU * p)


PERCH = dict(hip=(0.026, 0.0, 0.05), shank="6d5a4c", thin=0.0046, toe=0.032, low=0.028)
SHELLS = {
    "rooster": Shell(hip=(0.03, 0.012, 0.085), thin=0.0072, toe=0.042, stride=0.085, lift=0.034, rock=0.05, nods=0.034, low=0.012),
    "duck": Shell(hip=(0.034, 0.008, 0.045), thin=0.008, web=True, toe=0.034, stride=0.05, lift=0.02, rock=0.15, low=0.0),
    "owl": Shell(hip=(0.032, -0.03, 0.04), thin=0.009, toe=0.03, stride=0.045, lift=0.018, rock=0.15, wide=1.5, low=0.02),
    "woodpecker": Shell(**{**PERCH, "shank": "6d6a66"}),
    "tit": Shell(**PERCH),
    "bullfinch": Shell(**PERCH),
    "crossbill": Shell(**PERCH),
    "capercaillie": Shell(**{**PERCH, "shank": "8d7f70", "thin": 0.0056, "hip": (0.03, 0.0, 0.05)}),
    "raven": Shell(**{**PERCH, "shank": "2a2a2e", "thin": 0.0056, "hip": (0.03, 0.0, 0.05)}),
    "jay": Shell(**{**PERCH, "shank": "a97f63", "thin": 0.0056, "hip": (0.03, 0.0, 0.05)}),
    "cuckoo": Shell(**{**PERCH, "shank": "e5b32e", "thin": 0.0056, "hip": (0.03, 0.0, 0.05)}),
    "hawk": Shell(**{**PERCH, "shank": "e5b32e", "thin": 0.0056, "hip": (0.03, 0.0, 0.05)}),
    "crane": Shell(shoulder=0.21, hip=(0.026, 0.01, 0.135), shank="4a4a50", thin=0.0062, toe=0.034, stride=0.1, lift=0.05, rock=0.03, low=0.012),
    "hedgehog": Shell("four", hip=(0.046, 0.045, 0.05), shank="e9c79c", stride=0.045, lift=0.014, rock=0.07, low=0.034),
    "mole": Shell(None),
    "chick": Shell(hip=(0.032, 0.0, 0.03), thin=0.0065, toe=0.028, stride=0.045, lift=0.018, rock=0.16, low=0.026),
}


SOFT = ("snail", "bat", "adder", "lizard", "ant", "ladybird", "butterfly")


def recoloured(build, swap):
    """a young one's build in its own colours"""
    of = lambda c: swap.get(c, c) if c else c
    tail = build.tail and replace(build.tail, colour=of(build.tail.colour), tip=build.tail.tip and (of(build.tail.tip[0]), build.tail.tip[1]))
    return replace(build, belly=of(build.belly), sock=of(build.sock), coat=of(build.coat), mane=of(build.mane), tail=tail)


def bodied(name, draw, young=None):
    """`young` is what `young()` in animals.py knows of one: its colours, spots and stripes"""
    if name in BUILDS:
        build = BUILDS[name]
        if young:
            build = recoloured(build, young.swap)
            build = replace(build, mane=None, spots=("fbf3e2", 0.0078) if young.spots else build.spots, stripes=young.stripes)
        return Body(name, draw, build, bool(young))
    if name == "frog":
        return Frog(draw)
    if name in SOFT:
        return Soft(name, draw)
    if name == "magpie":
        return Flap(draw)
    shell = SHELLS[name]
    if hasattr(young, "swap"):
        shell = replace(shell, shank=young.swap.get(shell.shank, shell.shank))
    return Bird(name, draw, shell, bool(young))


# --- the acts. `src/engine/alive.ts` plays them by these same numbers.
REST_ACTS = [
    dict(),
    dict(blink=0.5),
    dict(blink=1),
    # to one side, with a blink on the way, and to the other
    dict(look=0.12, nod=-0.03, blink=0.4),
    dict(look=0.34, nod=-0.04, blink=0.7),
    dict(look=0.54, nod=0.0),
    dict(look=0.6, nod=0.02),
    dict(look=-0.12, nod=-0.03, blink=0.4),
    dict(look=-0.34, nod=-0.04, blink=0.7),
    dict(look=-0.54, nod=0.0),
    dict(look=-0.6, nod=0.02),
    # it draws breath, calls and lets go
    dict(nod=-0.12, crouch=0.25, blink=0.3),
    dict(nod=0.1, call=0.45),
    dict(nod=0.2, call=1, swish=0.4),
    dict(nod=0.18, call=0.85, swish=0.6),
    dict(nod=0.06, call=0.3, swish=0.3),
    # it tilts its head and thinks
    dict(tilt=0.1, nod=0.01),
    dict(tilt=0.21, nod=0.03),
    dict(tilt=0.25, nod=0.04),
    # its tail goes round once
    dict(swish=0.35),
    dict(swish=0.85, look=0.04),
    dict(swish=1.0, look=0.05),
    dict(swish=0.45, look=0.03),
    dict(swish=-0.3),
]
RISE, CYCLE = 4, 16

# It takes the food up in four frames, opens its mouth, shuts it on a bite, chews, and is glad. Those with paws hold it as they
# sit; the others stand over it and bow.
HOLDS = ("bear", "rabbit", "squirrel", "badger", "raccoon-dog", "mouse", "otter", "beaver")
EATS = [
    dict(up=0.16),
    dict(up=0.5),
    dict(up=0.84),
    dict(up=1.0),
    dict(up=1.0, jaw=0.45, lean=0.5),
    dict(up=1.0, jaw=0.9, lean=1.0),
    dict(up=0.97, jaw=0.08, lean=0.85, blink=0.6),
    dict(up=0.95, jaw=0.34, lean=0.4, blink=1),
    dict(up=0.94, jaw=0.16, lean=0.3, blink=1),
    dict(up=0.95, jaw=0.3, lean=0.36, blink=1),
    dict(up=0.95, lean=0.3, blink=1),
    dict(up=0.86, lean=-0.5, blink=1),
]
BITE = 5  # the frame whose mouth is at the food
EAT_TURN = -0.75


def eating(body, name):
    """the acts of a meal: `up` is how far its paws or its head are at the food, `lean` how its head goes to a bite"""
    acts = []
    for act in EATS:
        k, lean = act["up"], act.get("lean", 0.0)
        face = dict(jaw=act.get("jaw", 0.0), blink=act.get("blink", 0.0), turn=body.home_turn + (EAT_TURN - body.home_turn) * min(1.0, k * 1.2))
        if name in HOLDS:
            acts.append(dict(face, sit=1.0, raised=k, hands="holds", nod=-0.05 * k - 0.12 * lean))
        else:
            low = -0.22 if name == "hedgehog" else -0.4
            acts.append(dict(face, sit=1.0 - k, bow=k * (1 - 0.06 * (1 - lean)), crouch=0.3 * k, nod=low * k - 0.05 * lean))
    return acts
WINGBEAT = 12


def gait_acts(rest, walk, seats):
    """it gets up and turns the way it goes, and then the strides"""
    acts = []
    for k in range(RISE):
        t = smooth(0, 1, (k + 0.7) / RISE)
        acts.append(dict(turn=rest + (walk - rest) * t, sit=1 - t if seats else 0.0, crouch=0.5 * math.sin(math.pi * t), nod=-0.12 * math.sin(math.pi * t)))
    return acts + [dict(turn=walk, sit=0.0, p=k / CYCLE) for k in range(CYCLE)]


# How high its hands are and how far it stretches its legs as it cheers: the frames of a call, which `world-cheers` in
# index.css lifts off the ground.
CHEER = {11: (0.2, 0.0), 12: (0.7, 0.6), 13: (1.0, 1.0), 14: (0.95, 0.8), 15: (0.45, 0.2)}


def handed(acts, hands):
    """the squirrel's: it throws its hands up to cheer, and holds them where they are for the rest"""
    if hands == "happy":
        cheers = lambda i: dict(zip(("raised", "tall"), CHEER.get(i, (0.0, 0.0))))  # noqa: E731
        return [dict(a, hands=hands, **cheers(i)) for i, a in enumerate(acts)]
    calm = lambda a, k: a.get(k, 0.0) * 0.4  # noqa: E731
    return [dict(a, hands=hands, raised=1.0, nod=calm(a, "nod"), tilt=calm(a, "tilt")) for a in acts]


def squirrel(pose, size=0.82, turn=-0.55):
    """draws it with its hands low, for the joints to raise; `size` is the oak's"""

    def draw():
        scenery.squirrel(pose, "low")()
        o = first_root()
        o.scale, o.rotation_euler = (scenery.SQUIRREL * size,) * 3, (0, 0, turn)

    draw.home = scenery.__dict__
    return draw


# It runs on its hind legs when its hands are full.
UPRIGHT = replace(BUILDS["squirrel"], gait="upright", stride=0.1, lift=0.032)


def carrying(body, walks, right, walk=-0.85):
    """the squirrel with something over its head"""
    if not walks:
        return setting(body, handed(REST_ACTS, "carry"), right)
    full = dict(hands="carry", raised=1.0, sit=1.0)
    acts = [dict(full, tall=t, turn=body.home_turn + (walk - body.home_turn) * t) for t in (smooth(0, 1, (k + 0.7) / RISE) for k in range(RISE))]
    return setting(body, acts + [dict(full, tall=1.0, turn=walk, p=k / CYCLE) for k in range(CYCLE)], right)


def ground_of(name):
    """how far one cycle takes it, in the drawing's own measures"""
    if name in BUILDS or name in SHELLS:
        return ground(BUILDS.get(name) or SHELLS[name])
    if name == "frog":
        return Frog.GROUND
    return {"snail": 0.05}.get(name, 0.0)


def mark(out, name, build, scale, rises=0):
    """for pack.py: whether the squirrel's strip rests or goes as `build`, and how far a cycle takes it in the game's units"""
    what = {"goes": round(ground(build) * scenery.SQUIRREL * scale, 1), "rises": rises} if build else {"rests": True}
    with open(os.path.join(os.path.abspath(out), f"{name}.json"), "w") as f:
        json.dump(what, f)


def setting(body, acts, right, size=1.0):
    """what sets the scene for each frame"""
    glass = bpy.data.objects.new("mirror", None)
    sc.collection.objects.link(glass)
    glass.scale = (-size if right else size, size, size)

    def pose(i):
        body.pose(**acts[i])
        body.root.parent = glass

    pose.body = body
    return pose


def paw_at(body):
    """where what it holds is: across from its point and up, in the drawing's measures"""
    return body.root.rotation_euler.to_matrix() @ Vector((0, body.paw.y, body.paw.z)) * body.root.scale[0]


def acting(name, walks, right, draw, young=None, hands=None):
    """The frames of one strip, and what sets the scene for each: at rest, or getting up and going. It faces left as
    drawn; to the right it is its own mirror image in the same light."""
    who = "chick" if young and name in ("duck", "capercaillie") else name
    size = 0.68 if young else 1
    body = bodied(who, draw, young)
    aside = who in SIDE or who in ("bat", "magpie")
    if walks == "fly":
        acts = [dict(p=k / WINGBEAT, fly=True, turn=-1.15) for k in range(WINGBEAT)]
    elif walks == "eat":
        acts = eating(body, name)
    elif walks:
        if aside:
            acts = [dict(p=k / CYCLE) for k in range(CYCLE)]
        else:
            acts = gait_acts(body.home_turn - (0.6 if right and not hands else 0), -1.15, who in BUILDS)
    else:
        turn = None if aside or hands or not right else body.home_turn - 0.6
        acts = [dict(act, turn=turn) for act in REST_ACTS]
    if hands and not walks:
        acts = handed(acts, hands)
    far = 0 if walks in ("fly", "eat") else ground_of(who)  # nothing for the magpie, which is not there before its first pose
    return acts, setting(body, acts, right, size), far and far * body.root.scale[0] * size
