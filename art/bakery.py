"""Build the original bakery props in game coordinates and export their sockets."""
import math
import random
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(113)


def xyz(point):
    x, y, z = point
    return x, -z, y


def material(name, hex_color, roughness=.76, metal=0, emission=0):
    def linear(value):
        v = value / 255
        return v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4

    rgb = tuple(linear(int(hex_color[i:i + 2], 16)) for i in (0, 2, 4))
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    node = mat.node_tree.nodes.get("Principled BSDF")
    node.inputs["Base Color"].default_value = (*rgb, 1)
    node.inputs["Roughness"].default_value = roughness
    node.inputs["Metallic"].default_value = metal
    node.inputs["Emission Color"].default_value = (*rgb, 1)
    node.inputs["Emission Strength"].default_value = emission
    return mat


teal = material("Lagoon canvas", "24878a")
teal_edge = material("Deep teal piping", "285960")
saffron = material("Saffron canvas", "e4ad58")
braid = material("Champagne gold braid", "f8ce81")
brass = material("Cast brass fittings", "c7934e", .44, .38)
patina = material("Dark blue shop iron", "364752", .54, .3)
rubber = material("Dark umber rubber", "25232b")
enamel = material("Jade cart enamel", "346c65", .45, .17)
light_enamel = material("Chipped edge paint", "688e80", .55, .1)
sack = material("Unbleached flour linen", "c0a884")
sack_alt = material("Oat flour linen", "a68e73")
chalk = material("Pale flour dust", "ebd9b2")
stamp = material("Faded mulberry ink", "925653")
dough = material("Laminated pastry with egg wash", "ffffff", .49)
wood = [
    material("Salvaged board " + name, color)
    for name, color in zip(
        ("walnut", "oak", "chestnut", "cedar"),
        ("664852", "917160", "815c57", "a47c61"),
    )
]
wood_end = material("End grain and joints", "4e3946")
den_metal = material("Rooftop roof flashing", "514a61", .57, .15)
den_cloth = material("Dried berry roof canvas", "8a515e")
gold_glow = material("Warm lantern glass", "ffbb68", .46, emission=.9)


def pivot(name, parent=None, position=(0, 0, 0)):
    obj = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = xyz(position)
    return obj


def add(obj, parent, mat, smooth=False):
    obj.parent = parent
    obj.data.materials.append(mat)
    if smooth:
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    return obj


def mesh(parent, name, vertices, faces, mat, smooth=False):
    data = bpy.data.meshes.new(name)
    data.from_pydata([xyz(v) for v in vertices], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return add(obj, parent, mat, smooth)


def box(parent, center, dims, bevel, mat, roll=0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    scales = tuple(abs(v) for v in xyz(dims))
    for vertex in bm.verts:
        for axis, scale in enumerate(scales):
            vertex.co[axis] *= scale
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2,
                       affect="EDGES", clamp_overlap=True)
    data = bpy.data.meshes.new("Beveled boards")
    bm.to_mesh(data)
    bm.free()
    obj = bpy.data.objects.new("Beveled boards", data)
    bpy.context.collection.objects.link(obj)
    obj.location = xyz(center)
    obj.rotation_euler.y = -roll
    return add(obj, parent, mat)


def rod(parent, a, b, r1, r2, mat, sides=8):
    start, end = Vector(xyz(a)), Vector(xyz(b))
    delta = end - start
    bpy.ops.mesh.primitive_cone_add(vertices=sides, radius1=r1, radius2=r2,
                                   depth=delta.length, location=(start + end) / 2)
    obj = bpy.context.object
    obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
    return add(obj, parent, mat, True)


def oval(parent, center, radius, mat, segments=12, rings=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=xyz(center))
    obj = bpy.context.object
    obj.scale = tuple(abs(v) for v in xyz(radius))
    return add(obj, parent, mat, True)


def tube(parent, points, radius, mat, sides=6):
    vertices = []
    for i, point in enumerate(points):
        p = Vector(point)
        tangent = (Vector(points[min(i + 1, len(points) - 1)]) -
                   Vector(points[max(0, i - 1)])).normalized()
        normal = tangent.cross(Vector((0, 1, 0)))
        if normal.length < .01:
            normal = tangent.cross(Vector((1, 0, 0)))
        normal.normalize()
        binormal = tangent.cross(normal)
        for j in range(sides):
            angle = math.tau * j / sides
            vertices.append(p + radius * (math.cos(angle) * normal + math.sin(angle) * binormal))
    faces = [tuple(reversed(range(sides)))]
    for i in range(len(points) - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    return mesh(parent, "Curved trim", vertices, faces, mat, True)


def awning():
    shell = pivot("awning")
    canopy = pivot("awning-canopy", shell)

    def canopy_point(x, t):
        z = 2 + 94 * t
        y = 10 + 7.0 * math.sin(math.pi * t) - 9.0 * t
        y += .65 * math.sin(x * math.pi / 9.7) * math.sin(math.pi * t)
        return x, y, z

    def scallop(x, u):
        stripe = (x + 78) % 13 / 13
        return x, 1 - u * (5.6 + 4.6 * math.sin(stripe * math.pi)), 96 + math.sin(math.pi * u) * 1.6

    for i in range(12):
        xs = [-78 + (i + j / 6) * 13 for j in range(7)]
        mat = teal if i % 2 == 0 else saffron
        for rows, fn, flip in ((15, canopy_point, True), (5, scallop, False)):
            vertices = [fn(x, j / rows) for j in range(rows + 1) for x in xs]
            faces = []
            for j in range(rows):
                for k in range(6):
                    a = j * 7 + k
                    face = (a, a + 1, a + 8, a + 7)
                    faces.append(face[::-1] if flip else face)
            panel = mesh(canopy, "Tailored cloth", vertices, faces, mat, True)
            solidify = panel.modifiers.new("Canvas thickness", "SOLIDIFY")
            solidify.thickness = 1.05
        tube(canopy, [scallop(x, 1) for x in xs], .73, braid)
        seam = [canopy_point(xs[0], j / 15) for j in range(16)]
        tube(canopy, [(x, y + .28, z) for x, y, z in seam], .38, braid if i % 2 else teal_edge, 5)

    rod(canopy, (-79, 1, 96), (79, 1, 96), 1.9, 1.9, patina)
    for sign in (-1, 1):
        x = sign * 78
        tube(canopy, [canopy_point(x, j / 16) for j in range(17)], 1.15, braid)
        oval(canopy, (x, 1, 97), (2.55, 2.55, 2.55), brass)
        rod(shell, (x - sign * 4, 0, 4), (x - sign * 4, 4, 77), 1.25, 1.05, patina)
        bracket = [(x, -7 + 6.8 * math.sin(t), 7 + 6.8 * math.cos(t))
                   for t in [j * math.tau / 22 for j in range(23)]]
        tube(shell, bracket, 1.05, brass)
        box(shell, (x, 3, 1), (5, 22, 3), .8, patina)

    box(shell, (0, 10, 2), (157, 5, 5), 1.5, teal_edge)
    box(shell, (0, 12.8, 4), (158, 1.1, 1.8), .5, brass)


def wheel(parent, sign):
    group = pivot("cart-wheel-left" if sign < 0 else "cart-wheel-right",
                  parent, (sign * 38, 16, 10))
    vertices = []
    sides = 28
    profile = [(-4.7, 13.4), (-4.8, 14.1), (-3.7, 15.5), (-2, 16),
               (2, 16), (3.7, 15.5), (4.8, 14.1), (4.7, 13.4)]
    for x, r in profile:
        for i in range(sides):
            angle = math.tau * i / sides
            vertices.append((x, r * math.cos(angle), r * math.sin(angle)))
    faces = []
    for j in range(len(profile)):
        for i in range(sides):
            a, b = j * sides + i, j * sides + (i + 1) % sides
            c, d = (b + sides) % len(vertices), (a + sides) % len(vertices)
            faces.append((a, b, c, d))
    mesh(group, "Wheel tire", vertices, faces, rubber, True)
    rod(group, (-4.4, 0, 0), (4.4, 0, 0), 13.6, 13.6, patina, sides)
    rod(group, (sign * 4.3, 0, 0), (sign * 4.9, 0, 0), 11.8, 11.8, light_enamel, sides)
    for k in range(6):
        angle = math.tau * k / 6
        rod(group, (sign * 5, 0, 0), (sign * 5, 9.5 * math.cos(angle), 9.5 * math.sin(angle)),
            1.45, .75, enamel)
    rod(group, (sign * 4.5, 0, 0), (sign * 6.5, 0, 0), 3.5, 3, brass, 12)


def flour_sack(parent, x, y, z, factor, mat, tilt):
    sides = 22
    rings = [(0, 13, 10), (2, 16, 12), (8, 17, 13), (17, 17.3, 13),
             (26, 15.3, 11), (34, 12.3, 9), (40, 6.1, 5), (43, 4, 3.4),
             (46, 6.1, 4.1), (48, 5.6, 3.7)]
    vertices = []
    for row, (height, width, depth) in enumerate(rings):
        for i in range(sides):
            theta = math.tau * i / sides
            wrinkle = 1 + (.035 + row * .006) * math.cos(5 * theta + row * .55)
            vertices.append((x + factor * (tilt * height + width * math.cos(theta) * wrinkle),
                             y + factor * (height + .8 * math.sin(3 * theta + row)),
                             z + factor * depth * math.sin(theta) * wrinkle))
    faces = [tuple(range(sides))]
    for row in range(len(rings) - 1):
        for i in range(sides):
            a = row * sides + i
            b = row * sides + (i + 1) % sides
            faces.append((b, a, a + sides, b + sides))
    faces.append(tuple(reversed(range(len(vertices) - sides, len(vertices)))))
    mesh(parent, "Shaped linen flour sack", vertices, faces, mat, True)
    neck = [(x + factor * (43 * tilt + 4.2 * math.cos(t)), y + factor * 43.2,
             z + factor * 3.55 * math.sin(t)) for t in [i * math.tau / 16 for i in range(17)]]
    tube(parent, neck, .73 * factor, chalk)
    xx, yy, zz = x + factor * tilt * 16, y + factor * 16, z + factor * 13
    box(parent, (xx, yy, zz), (13 * factor, 12 * factor, .55), .25, chalk)
    for k in range(3):
        rod(parent, (xx - 4 * factor, yy + (k - 1) * 2.8 * factor, zz + .5),
            (xx + (4 - k) * factor, yy + (k - 1) * 2.8 * factor, zz + .5), .48, .48, stamp, 5)


def cart():
    base = pivot("cart")
    for sign in (-1, 1):
        wheel(base, sign)
    box(base, (0, 16, 10), (74, 5, 5), 1.6, patina)
    box(base, (0, 29, -1), (71, 12, 61), 3, enamel)
    box(base, (0, 36, -1), (73, 4, 64), 1.8, light_enamel)
    for x in (-31, 31):
        box(base, (x, 13, -27), (7, 25, 7), 1.5, patina, -.12 if x < 0 else .12)
        rod(base, (x, 30, -29), (x, 96, -37), 2.45, 2.0, enamel)
        rod(base, (x, 55, -33), (x, 51, 25), 2.25, 2.25, brass)
        rod(base, (x, 36, 27), (x, 51, 25), 2.5, 2.15, enamel)
    rod(base, (-31, 96, -37), (31, 96, -37), 2.15, 2.15, patina)
    rod(base, (-19, 96, -37), (19, 96, -37), 3.3, 3.3, rubber)
    box(base, (0, 28, 30), (68, 6, 3), .9, brass)
    for x in (-27, -18, 18, 27):
        oval(base, (x, 28, 32), (1.3, 1.3, .57), chalk)
    flour_sack(base, -17, 37, 9, .92, sack, -.12)
    flour_sack(base, 15, 37, 12, 1, sack_alt, .10)
    flour_sack(base, 0, 48, -15, .98, sack, .07)
    for _ in range(22):
        x = rng.uniform(-30, 30)
        z = rng.uniform(17, 29)
        oval(base, (x, 38.2, z), (rng.uniform(.7, 2.8), rng.uniform(.18, .6), rng.uniform(.5, 1.6)),
             chalk, 8, 4)


def croissant():
    root = pivot("croissant")
    rings, sides = 102, 28
    vertices = []
    colors = []
    for j in range(rings + 1):
        progress = j / rings
        theta = (progress * 2 - 1) * 1.65
        ax, az = math.sin(theta), math.cos(theta)
        ridge = math.sin(math.pi * progress) ** .68
        for i in range(sides):
            phi = math.tau * i / sides
            top = max(0, math.sin(phi))
            turn = progress * math.tau * 7 + .6 + .32 * math.cos(phi)
            groove = (.5 + .5 * math.cos(turn)) ** 8
            wrap = 1 - .17 * groove
            ripple = 1 + .026 * math.sin(11 * phi + 20 * progress) + .025 * math.sin(7 * phi - 17 * progress)
            radius = (.22 + 7.9 * ridge) * wrap * ripple
            h = (.18 + 6.22 * ridge) * wrap * ripple
            vertices.append((18.5 * ax + ax * radius * math.cos(phi),
                             1.2 + 5.12 * ridge + h * math.sin(phi),
                             14.4 * az - 7.2 + az * radius * math.cos(phi)))
            pale_layer = (.5 + .5 * math.cos(turn + .69)) ** 12
            pore = math.sin(19 * phi + progress * 117) * math.sin(9 * phi - progress * 143)
            tone = .28 * top - .38 * groove + .16 * pale_layer + .055 * pore
            rgb = (max(0, min(1, (base + offset * tone) / 255))
                   for base, offset in ((207, 112), (126, 133), (51, 119)))
            colors.append((*rgb, 1))
    faces = [tuple(reversed(range(sides)))]
    for j in range(rings):
        for i in range(sides):
            a, b = j * sides + i, j * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    pastry = mesh(root, "Seven folds of laminated dough", vertices, faces, dough, True)
    paint = pastry.data.color_attributes.new(name="Crust browning", type="BYTE_COLOR", domain="POINT")
    paint.data.foreach_set("color_srgb", [channel for color in colors for channel in color])
    nodes = dough.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = paint.name
    dough.node_tree.links.new(color.outputs["Color"], nodes.get("Principled BSDF").inputs["Base Color"])


def hideout():
    root = pivot("hideout")
    box(root, (0, 4, 0), (459, 8, 98), 2.5, wood_end)
    for i in range(13):
        x = -211 + 35.15 * i
        box(root, (x, 8.25, 0), (34.65, 3.5, 96), 1.2, wood[i % 4])
        for z in (-41, 42):
            rod(root, (x - 10, 9.9, z), (x - 10, 10.2, z), .9, .9, den_metal, 5)
    for x in (-194, -59, 71, 190):
        box(root, (x, 25, -42), (7, 37, 8), 1.4, wood_end)
        box(root, (x, 44, -42), (8.5, 3.5, 9), .9, den_metal)
    box(root, (0, 39, -42), (396, 7, 7), 1.35, wood[2])
    box(root, (0, 25, -42), (396, 4, 6), 1.1, wood[0])
    for x in (-172, -52, 60, 174):
        box(root, (x, 33, -42), (23, 3, 6.3), .9, wood[2], .56)
    # A salvaged bakery display stands behind the den's walking surface.
    for x in (-87, 87):
        box(root, (x, 51, -28), (7, 84, 8), 1.2, wood[0])
    box(root, (0, 47, -26), (170, 6, 23), 1.3, wood[1])
    box(root, (0, 78, -29), (183, 7, 7), 1.4, wood[2])
    for i in range(12):
        x = -84 + 15.2 * i
        p = [(x + dx, 88 + y, z) for dx, y, z in ((-7.7, 0, -41), (7.7, 0, -41),
             (7.7, -6, -10), (-7.7, -6, -10))]
        panel = mesh(root, "Reclaimed tin cap", p, [(3, 2, 1, 0)], den_metal if i % 3 == 0 else den_cloth)
        mod = panel.modifiers.new("Tin thickness", "SOLIDIFY")
        mod.thickness = 1.5
        rod(root, (x - 7.5, 88, -41), (x - 7.5, 82.2, -10), .65, .65, den_metal, 5)
    box(root, (0, 44.5, -14), (171, 2, 1.5), .45, brass)
    for x in (-61, 0, 61):
        box(root, (x, 51.5, -26), (35, 3, 17), .7, teal_edge)
        box(root, (x, 53.2, -26), (31, 1.4, 14), .4, brass)
    # Small salvage lanterns leave the central display slots clear.
    for x in (-98, 98):
        rod(root, (x, 40, -28), (x, 56, -28), 4, 4, gold_glow, 8)
        rod(root, (x, 39, -28), (x, 41, -28), 5.5, 5.5, patina, 8)
        rod(root, (x, 55, -28), (x, 61, -28), 5.8, 1.2, patina, 8)
        for dx in (-3.8, 3.8):
            rod(root, (x + dx, 40, -26), (x + dx, 56, -26), .59, .59, patina, 6)


def prepare():
    """Bake details and merge by finish under each independently moving pivot."""
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    batches = {}
    for obj in meshes:
        # Normalize normals for the swept and tessellated custom geometry.
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(obj.data)
        bm.free()
        if obj.modifiers:
            bpy.context.view_layer.objects.active = obj
            for modifier in list(obj.modifiers):
                bpy.ops.object.modifier_apply(modifier=modifier.name)
        key = (obj.parent.name, tuple(mat.name for mat in obj.data.materials))
        batches.setdefault(key, []).append(obj)
    for (parent_name, materials), objects in batches.items():
        bpy.context.view_layer.objects.active = objects[0]
        for obj in objects:
            obj.select_set(True)
        if len(objects) > 1:
            bpy.ops.object.join()
        objects[0].name = f"{parent_name} {materials[0]}"
        objects[0].select_set(False)


awning()
cart()
croissant()
hideout()
prepare()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "art" / "bakery.blend"), compress=True)
bpy.ops.export_scene.gltf(filepath=str(ROOT / "assets" / "bakery.glb"),
                         export_format="GLB", export_yup=True, export_vertex_color="MATERIAL")
