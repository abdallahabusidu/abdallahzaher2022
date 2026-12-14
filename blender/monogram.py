# Builds the 3D "AZ" monogram scene and exports it for the web.
# Run: /Applications/Blender.app/Contents/MacOS/Blender -b -P blender/monogram.py
# Outputs: public/models/monogram.glb and public/art/hero-3d-poster.webp
import math
import os

import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def srgb(hex_):
    c = [int(hex_[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def material(name, color, metallic=0.0, roughness=0.5, emission=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = roughness
    if emission:
        p.inputs["Emission Color"].default_value = (*emission, 1)
        p.inputs["Emission Strength"].default_value = strength
    return m


chrome = material("Chrome", srgb("#e9e4f2"), metallic=1, roughness=0.14)
coral = material("Coral", srgb("#ff665e"), roughness=0.3, emission=srgb("#ff665e"), strength=4)
gem = material("Gem", (1, 1, 1), metallic=0.15, roughness=0.22)

# --- Monogram: the header logo's SVG path (viewBox 66x36), drawn as a chrome tube
strokes = [
    [(2, 31), (22, 4), (41, 31)],  # A
    [(12, 21), (32, 21)],  # A crossbar
    [(32, 5), (60, 5), (38, 30), (63, 30)],  # Z
]
R = 0.19
parts = []
for pts in strokes:
    pts = [((x - 32.5) / 10, (17.5 - y) / 10) for x, y in pts]  # centred, 1 unit = 10 px
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        length = math.hypot(x1 - x0, z1 - z0)
        bpy.ops.mesh.primitive_cylinder_add(
            radius=R, depth=length, vertices=32,
            location=((x0 + x1) / 2, 0, (z0 + z1) / 2),
            rotation=(0, math.atan2(x1 - x0, z1 - z0), 0),
        )
        parts.append(bpy.context.object)
    for x, z in pts:  # rounded joints and caps
        bpy.ops.mesh.primitive_uv_sphere_add(radius=R, segments=32, ring_count=16, location=(x, 0, z))
        parts.append(bpy.context.object)
bpy.ops.object.select_all(action="DESELECT")
for o in parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()  # one mesh = one draw call (guide ch. 10)
mono = bpy.context.object
mono.name = "Monogram"
mono.data.materials.append(chrome)
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))

# --- Orbit ring (lies flat in the XY plane; code tilts it)
bpy.ops.mesh.primitive_torus_add(major_radius=3.9, minor_radius=0.022, major_segments=160, minor_segments=10)
ring = bpy.context.object
ring.name = "Ring"
ring.data.materials.append(coral)

# --- Four "worlds", one per featured product (coloured in code from the project palette)
shapes = [
    ("World_koapath", lambda: bpy.ops.mesh.primitive_torus_add(major_radius=0.26, minor_radius=0.11, major_segments=48, minor_segments=16), True),
    ("World_douoon", lambda: bpy.ops.mesh.primitive_ico_sphere_add(radius=0.32, subdivisions=1), False),
    ("World_nearmiss", lambda: bpy.ops.mesh.primitive_cone_add(radius1=0.3, depth=0.5, vertices=4), False),
    ("World_ai-kids-club", lambda: bpy.ops.mesh.primitive_uv_sphere_add(radius=0.3, segments=32, ring_count=16), True),
]
worlds = []
for name, add, smooth in shapes:
    add()
    o = bpy.context.object
    o.name = name
    o.data.materials.append(gem)
    if smooth:
        bpy.ops.object.shade_smooth()
    worlds.append(o)

# Apply transforms so every node exports with scale 1 / rotation 0 (guide ch. 6)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

os.makedirs(os.path.join(ROOT, "public/models"), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(ROOT, "public/models/monogram.glb"),
    export_format="GLB",
    export_yup=True,
    export_apply=True,
    export_cameras=False,
    export_lights=False,
)

# --- Poster render: the first frame people see before WebGL is ready (guide ch. 11/12)
orbit = bpy.data.objects.new("Orbit", None)
scene.collection.objects.link(orbit)
orbit.rotation_euler = (math.radians(14), math.radians(-9), 0)
ring.parent = orbit
for i, (o, c) in enumerate(zip(worlds, ["#ff827a", "#edc28a", "#c9f179", "#d0a0ff"])):
    a = i / len(worlds) * math.tau + 0.6
    o.parent = orbit
    o.location = (math.cos(a) * 3.9, math.sin(a) * 3.9, 0)
    o.rotation_euler = (0.5, 0.7, 0)
    m = gem.copy()
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*srgb(c), 1)
    p.inputs["Emission Color"].default_value = (*srgb(c), 1)
    p.inputs["Emission Strength"].default_value = 0.5
    o.data.materials[0] = m
mono.rotation_euler = (0, 0, math.radians(-14))

cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
scene.collection.objects.link(cam)
cam.data.lens = 60  # narrow, product-shot lens
cam.location = (0, -16, 1.2)
cam.rotation_euler = (math.radians(86), 0, 0)
scene.camera = cam

key = bpy.data.objects.new("Key", bpy.data.lights.new("Key", "AREA"))
key.data.energy = 1200
key.data.size = 6
key.location = (5, -6, 6)
key.rotation_euler = (math.radians(50), 0, math.radians(40))
rim = bpy.data.objects.new("Rim", bpy.data.lights.new("Rim", "AREA"))
rim.data.energy = 1500
rim.data.color = srgb("#ff665e")
rim.data.size = 4
rim.location = (-6, 4, 2)
rim.rotation_euler = (math.radians(-70), 0, math.radians(-130))
for l in (key, rim):
    scene.collection.objects.link(l)

world = bpy.data.worlds.new("World")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (*srgb("#9a92c0"), 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.8
scene.world = world

scene.render.engine = "BLENDER_EEVEE"
scene.render.film_transparent = True
scene.render.resolution_x = 1400
scene.render.resolution_y = 1400
scene.view_settings.view_transform = "AgX"
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.quality = 82
scene.render.filepath = os.path.join(ROOT, "public/art/hero-3d-poster.webp")
bpy.ops.render.render(write_still=True)
