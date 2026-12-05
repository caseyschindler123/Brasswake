"""Render Brasswake's original creature models with Blender 4.5 in background mode.

blender -b -t 4 -P arttools/render_creatures.py -- OUTPUT b403 [preview]
Coordinates are longitudinal, left, and vertical in the creature's rest frame.
"""
import math
import random
from pathlib import Path
import sys

import bpy
from mathutils import Vector


# Body length, width, height, tail length, body finish, muzzle finish.
SPECIES = {
    "b403": (1, 1, 1, 1, "#a18a73", "#3d322b"),
    "l21": (1.04, 1.10, 1.04, 1, "#adb0b4", "#414752"),
    "d71": (1.01, 1.00, 1.03, 1, "#d0dadf", "#495869"),
    "l24": (1.09, 1.17, 1.08, 1, "#e2d9c4", "#60584e"),
    "l29": (1.13, .77, 1.08, 1.11, "#454755", "#252731"),
    "d51": (1.07, 1.11, .97, .73, "#704535", "#2d2222"),
    "a4": (.96, .72, .88, 1.2, "#c47239", "#604031"),
    "a2": (.95, .77, 1.22, .19, "#a17352", "#4e3829"),
    "l13": (1.01, .84, .84, 1.27, "#67784b", "#374633"),
}

def linear(value):
    return ((value + .055) / 1.055) ** 2.4 if value > .04045 else value / 12.92


def color(hex_value, factor=1):
    return tuple(linear(min(1, int(hex_value[i:i+2], 16) / 255 * factor)) for i in (1, 3, 5)) + (1,)


def material(name, tint, roughness=.85):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color(tint)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = roughness
    return mat


WOLVES = {"b403", "l21", "d71", "l24"}
OVERSCAN = {"l21", "d71", "l24", "l29", "d51", "a2", "l13"}

def fur_regions(nodes, links, separate, noise, base, tint):
    def scalar(operation, a, b):
        node = nodes.new("ShaderNodeMath")
        node.operation = operation
        for socket, value in zip(node.inputs, (a,b)):
            if isinstance(value,(float,int)):
                socket.default_value = value
            else:
                links.new(value,socket)
        return node.outputs[0]

    def mask(value, lo, hi):
        node = nodes.new("ShaderNodeMapRange")
        node.inputs["From Min"].default_value = lo
        node.inputs["From Max"].default_value = hi
        links.new(value,node.inputs["Value"])
        return node.outputs[0]

    def glaze(original, weight, tone):
        node = nodes.new("ShaderNodeMixRGB")
        node.inputs[2].default_value = tone
        links.new(weight,node.inputs[0])
        links.new(original,node.inputs[1])
        return node.outputs[0]

    x,y,z = (separate.outputs[axis] for axis in 'XYZ')
    fleck = scalar('MULTIPLY',scalar('SUBTRACT',noise,.5),.26)
    broken_height = scalar('ADD',z,fleck)
    top = mask(broken_height,.73,.92)
    ridge = scalar('SUBTRACT',1,mask(scalar('ABSOLUTE',y,0),.082,.22))
    saddle = scalar('MULTIPLY',top,ridge)
    saddle = scalar('MULTIPLY',saddle,scalar('SUBTRACT',1,mask(x,.36,.66)))
    base = glaze(base,saddle,color(tint,.44))

    side = mask(scalar('ABSOLUTE',y,0),.077,.14)
    throat = scalar('SUBTRACT',1,mask(broken_height,.65,.92))
    ruff = scalar('MULTIPLY',mask(x,.14,.48),throat)
    cheek = scalar('MULTIPLY',mask(x,.46,.66),side)
    cheek = scalar('MULTIPLY',cheek,scalar('SUBTRACT',1,mask(broken_height,1.02,1.18)))
    bib = scalar('MAXIMUM',ruff,cheek)
    bib = scalar('MAXIMUM',bib,scalar('SUBTRACT',1,mask(broken_height,.08,.26)))
    return glaze(base,scalar('MULTIPLY',bib,.80),color(tint,1.42))


def textured_finish(name, tint, reference, frequency, roughness, metallic=0):
    result = material(name,tint,roughness)
    nodes, links = result.node_tree.nodes,result.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Metallic"].default_value = metallic
    coord = nodes.new("ShaderNodeTexCoord")
    coord.object = reference
    scale = nodes.new("ShaderNodeVectorMath")
    scale.operation = 'MULTIPLY'
    scale.inputs[1].default_value = frequency
    links.new(coord.outputs["Object"],scale.inputs[0])
    texture = nodes.new("ShaderNodeTexNoise")
    texture.inputs["Scale"].default_value = 4
    texture.inputs["Detail"].default_value = 3
    links.new(scale.outputs[0],texture.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = .19
    ramp.color_ramp.elements[0].color = color(tint,.55)
    ramp.color_ramp.elements[1].position = .85
    ramp.color_ramp.elements[1].color = color(tint,1.48)
    links.new(texture.outputs["Fac"],ramp.inputs[0])
    links.new(ramp.outputs[0],shader.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = .34
    bump.inputs["Distance"].default_value = .022
    links.new(texture.outputs["Fac"],bump.inputs["Height"])
    links.new(bump.outputs[0],shader.inputs["Normal"])
    return result


def coat_shader(tint, species, reference):
    mat = material("Coat", tint)
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Sheen Weight"].default_value = .19 if species != "l13" else .05
    coord = nodes.new("ShaderNodeTexCoord")
    coord.object = reference
    mapping = nodes.new("ShaderNodeVectorMath")
    mapping.operation = 'MULTIPLY'
    mapping.inputs[1].default_value = (2.6, 13, 10) if species != "l13" else (7, 8, 8)
    links.new(coord.outputs["Object"], mapping.inputs[0])
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 5
    noise.inputs["Detail"].default_value = 2.6
    links.new(mapping.outputs[0], noise.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = .20
    ramp.color_ramp.elements[0].color = color(tint,.63)
    ramp.color_ramp.elements[1].position = .83
    ramp.color_ramp.elements[1].color = color(tint,1.27)
    links.new(noise.outputs["Fac"], ramp.inputs[0])
    fine = nodes.new("ShaderNodeBump")
    fine.inputs["Strength"].default_value = .16
    fine.inputs["Distance"].default_value = .027
    links.new(noise.outputs["Fac"], fine.inputs["Height"])
    links.new(fine.outputs[0], shader.inputs["Normal"])
    separate = nodes.new("ShaderNodeSeparateXYZ")
    links.new(coord.outputs["Object"], separate.inputs[0])
    band = nodes.new("ShaderNodeValToRGB")
    for step, tone in [(0, .62), (.37, .77), (.48, .91), (.65, .94), (.88, .41), (1, .24)]:
        el = band.color_ramp.elements[0 if step == 0 else -1] if step in (0, 1) else band.color_ramp.elements.new(step)
        el.color = (tone, tone, tone, 1)
    links.new(separate.outputs["Z"], band.inputs[0])
    mix = nodes.new("ShaderNodeMixRGB")
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1
    links.new(ramp.outputs[0], mix.inputs[1])
    links.new(band.outputs[0], mix.inputs[2])
    finish = mix.outputs[0]
    if species in WOLVES:
        finish = fur_regions(nodes,links,separate,noise.outputs["Fac"],finish,tint)
    links.new(finish, shader.inputs["Base Color"])
    return mat


def ellipsoid(point, scale, mat=None, aim=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, location=point)
    ob = bpy.context.object
    ob.scale = scale
    if aim is not None:
        ob.rotation_euler = Vector(aim).to_track_quat('Z','Y').to_euler()
    if mat:
        ob.data.materials.append(mat)
    for face in ob.data.polygons:
        face.use_smooth = True
    return ob


def segment(start, end, radii, mat=None):
    a, b = Vector(start), Vector(end)
    size = (*radii, (a-b).length*.61)
    return ellipsoid((a+b)/2, size, mat, b-a)


def panel(rows, material, thickness):
    """Smooth, closed ear or wing built from a perimeter and raised center."""
    vertices = rows
    faces = [(i, (i+1)%(len(rows)-1), len(rows)-1) for i in range(len(rows)-1)]
    mesh = bpy.data.meshes.new("Membrane")
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    obj = bpy.data.objects.new("Membrane",mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    solid = obj.modifiers.new("Thickness", "SOLIDIFY")
    solid.thickness = thickness
    bevel = obj.modifiers.new("Soft perimeter", "BEVEL")
    bevel.width = thickness
    bevel.segments = 3
    for face in mesh.polygons:
        face.use_smooth = True
    return obj


def fuse(parts, mat):
    bpy.ops.object.select_all(action='DESELECT')
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj = parts[0]
    obj.data.remesh_voxel_size = .018
    bpy.ops.object.voxel_remesh()
    smooth = obj.modifiers.new("Sculpt smoothing","SMOOTH")
    smooth.factor = .85
    smooth.iterations = 6
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = True
    return obj


def guard_hairs(model, material):
    """Lay tapered locks over the coat, following the surface and growth direction."""
    rng = random.Random(743)
    verts, faces = [], []
    mesh = model.data
    matrix = model.matrix_world.copy()
    mesh.calc_loop_triangles()

    for triangle in mesh.loop_triangles:
        # Approximate evenly spaced candidates across the remeshed body.
        center = matrix @ (sum((mesh.vertices[i].co for i in triangle.vertices),Vector()) / 3)
        x,y,z = center
        saddle = -.50 < x < .33 and z > .77
        cheek = .28 < x < .78 and abs(y) > .07 and .73 < z < 1.15
        hock = x < -.22 and abs(y) > .087 and .16 < z < .36
        neck = .24 < x < .60 and abs(y) > .095 and .61 < z < 1.02
        if not (saddle or cheek or hock or neck):
            continue
        if rng.random() > min(.25,triangle.area*87):
            continue
        normal = (matrix.to_3x3() @ triangle.normal).normalized()
        drift = Vector((-.70,0,-.79 if not saddle else -.20))
        flow = drift-normal*drift.dot(normal)
        if flow.length_squared < .02:
            continue
        flow.normalize()
        lateral = normal.cross(flow)
        length = rng.uniform(.034,.08) * (.64 if hock else 1)
        width = rng.uniform(.007,.013)
        root = center+normal*.013
        bend = root+flow*(length*.46)+normal*.012
        point = root+flow*length+normal*rng.uniform(.007,.021)
        start = len(verts)
        verts.extend((root-lateral*width,root+lateral*width,
                      bend-lateral*width*.57,bend+lateral*width*.57,point))
        faces.extend(((start,start+1,start+3,start+2),(start+2,start+3,start+4)))

    mesh = bpy.data.meshes.new("Directional guard hairs")
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj = bpy.data.objects.new("Directional guard hairs",mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    for face in mesh.polygons:
        face.use_smooth = True
    return obj


def paw_track(phase, stride, anticipation, attack):
    # A trotting foot moves back at constant speed against travel during stance.
    if phase is None:
        return .07*attack - .08*anticipation, 0
    if phase < .52:
        return stride*(.26-phase), 0
    swing = (phase-.52)/.48
    return stride*(-.26 + .52*(swing*swing*(3-2*swing))), .13*math.sin(math.pi*swing)


def sculpt(species, phase, anticipation, attack, jaw, facing, mats):
    length, width, height, tail_length, _, _ = SPECIES[species]
    wolf = species in WOLVES
    deer, fox, drake = species == "a2", species == "a4", species == "l13"
    coat, face, dark, ear, ivory, iris, armor, membrane, ribs = mats
    shift = -.09*anticipation+.13*attack
    bob = .031*math.cos((phase or 0)*math.tau*2) if phase is not None else 0
    def p(x,y,z):
        return (x*length, y*width, z*height)
    def ball(x,y,z,rx,ry,rz,mat=None,aim=None):
        return ellipsoid(p(x,y,z),p(rx,ry,rz),mat,aim)

    body = [
        ball(.16+shift,0,.70+bob-.1*anticipation,.35,.187,.263),
        ball(-.2+shift,0,.68+bob,.34,.137,.163),
        ball(-.44+shift,0,.69+bob,.24,.148,.181),
    ]
    if wolf:
        body += [
            ball(.24+shift,0,.80+bob-.1*anticipation,.266,.191,.224),
            ball(-.42+shift,0,.72+bob,.223,.157,.204),
        ]
    if deer:
        for part in body:
            bpy.data.objects.remove(part,do_unlink=True)
        body = [
            ball(.22+shift,0,.70+bob,.31,.135,.211),
            ball(-.17+shift,0,.68+bob,.39,.152,.183),
            ball(-.47+shift,0,.68+bob,.22,.134,.18),
        ]
    extras = []
    head_x = (.62 if wolf else .73 if drake else .67)+shift+.19*attack
    head_z = (1.09 if wolf else 1.17 if deer else .95)+bob-.22*anticipation-.075*attack
    neck_z = .72 + bob - .09*anticipation
    body.extend([
        segment(p(.25+shift,0,neck_z),p(head_x-.06,0,head_z),(.174*width,.216*width)),
        ball(head_x-.12,0,head_z-.04,.20,.161,.172 if not deer else .11),
        ball(head_x,0,head_z,.152,.119,.132),
        segment(p(head_x+.016,0,head_z-.028),p(head_x+(.14 if deer else .218)+(fox or drake)*.03,0,head_z-.093),(.068*width,.078*height)),
    ])
    if fox:
        extras.append(segment(p(.24,0,.62+bob),p(head_x+.018,0,head_z-.087),(.076,.106),ivory))
    if drake:
        extras.append(ball(head_x+.115,0,head_z-.062,.128,.112,.056,face))
    if wolf:
        body += [
            ball(.43+shift,0,head_z-.19,.22,.176,.21),
            ball(head_x+.016,0,head_z+.025,.123,.108,.116),
        ]
    muzzle_x = head_x+(.14 if deer else .22)+(fox or drake)*.03
    extras.append(ball(muzzle_x,0,head_z-.089,*((.045,.066,.040) if wolf else (.044,.064,.038)),dark))
    extras.append(segment(p(head_x+.02,0,head_z-.088),p(muzzle_x-.018-.039*jaw,0,head_z-.123-.17*jaw),(.042*width,.05*height),face))
    for side in (-1,1):
        extras.append(ball(head_x+.052,.091*side,head_z+.003,.036,.019,.025,dark))
        extras.append(ball(head_x+.061,.106*side,head_z+.003,
                           .022 if drake else .014,.013 if drake else .009,.014,iris))
        if drake:
            extras.append(ball(head_x+.069,.117*side,head_z+.003,.005,.005,.010,dark))
        if jaw > .28:
            extras.append(segment(p(muzzle_x-.08,.035*side,head_z-.104),p(muzzle_x-.073,.034*side,head_z-.143),(.012,.011),ivory))
        ear_height = .237 if wolf else .19 if fox else .176 if not deer else .23
        ear_spread = abs(side) * (.08 if deer else .035)
        outline = [p(head_x-.15,side*.045,head_z+.066),p(head_x-.011,side*.151,head_z+.065),
                   p(head_x-.056,side*(.14+ear_spread),head_z+ear_height+.06),p(head_x-.08,side*.113,head_z+.11)]
        extras.append(panel(outline, face if wolf else coat, .038 if not drake else .018))
        outlines = [Vector(v) for v in outline]
        center = sum(outlines,Vector()) / 4
        inset = [(v.lerp(center,.25)+Vector((.020,0,.006))) for v in outlines]
        extras.append(panel(inset, ear, .010))
        # Tufts break the cheek/ruck silhouette in multiple bearings.
        if not (deer or drake):
            for i in range(3):
                z = head_z - (.022+i*.068 if wolf else .012+i*.046)
                if wolf:
                    body.append(segment(p(head_x-.09,side*(.121-i*.006),z),
                                        p(head_x-.26-i*.027,side*(.177-i*.008),z-.068),(.046,.052)))
                else:
                    body.append(segment(p(head_x-.09,side*(.121-i*.006),z),
                                        p(head_x-.26-i*.024,side*(.156-i*.01),z-.05),(.039,.049)))

    for hind in (False,True):
        for side in (-1,1):
            x = -.45 if hind else .29
            y = side*(.113 if hind else .137)
            opposite = (side < 0) != hind
            leg_phase = None if phase is None else (phase+.5*opposite)%1
            slide, lift = paw_track(leg_phase,.91 if not deer else 1.06,anticipation,attack)
            foot = (x+slide+(side*.027), y*1.12, (.039 if deer else .045)+lift)
            upper = (x+shift,y,.66+bob-(.08*anticipation if not hind else .036*anticipation))
            knee = (x+(.15 if hind else -.055)+slide*.49,y*1.07,.38+lift*.53+bob*.52)
            if deer and not hind:
                knee = (x+slide*.46,y*1.07,.36+lift*.52)
            hock = (x+(-.144 if hind and wolf else -.107 if hind else -.036 if wolf else -.056)+slide*.8,y*1.11,.19+lift*.82)
            thickness = (.58 if deer else .74 if fox else 1)
            body.append(segment(p(*upper),p(*knee),(.112*thickness if hind else .09*thickness,.095*thickness)))
            body.append(segment(p(*knee),p(*hock),(.061*thickness,.061*thickness)))
            body.append(segment(p(*hock),p(*foot),(.035*thickness,.044*thickness)))
            if fox:
                extras.append(segment(p(*hock),p(*foot),(.029,.036),dark))
            paw = ball(foot[0]+.023,foot[1],foot[2],.076*thickness,.058*thickness,.044, dark if deer or fox else None)
            (extras if deer or fox else body).append(paw)
            if drake:
                for toe in (-1,1):
                    extras.append(ball(foot[0]+.075,foot[1]+.026*toe,foot[2]-.011,.039,.016,.017,ivory))

    sweep = .15*math.sin((phase or 0)*math.tau-.4)
    tip = (-.56-tail_length*.63,sweep,.28+(fox or drake)*.22 + anticipation*.15)
    start = (-.58+shift,0,.71+bob)
    midpoint = (-.56-tail_length*.31,sweep*.47,.47 if not deer else .63)
    tail_radius = .115 if wolf else .111 if fox else .092 if not deer else .062
    body.append(segment(p(*start),p(*midpoint),(tail_radius*.88,tail_radius)))
    body.append(segment(p(*midpoint),p(*tip),(tail_radius*.66,tail_radius*.77)))
    if wolf:
        body.append(segment(p(*midpoint),p(tip[0]+.075,tip[1],tip[2]+.03),(.104,.116)))
        body.append(segment(p(tip[0]+.11,tip[1],tip[2]+.03),p(tip[0]-.035,tip[1],tip[2]-.017),(.054,.065)))
    if fox or deer:
        extras.append(segment(p(*tip),p(tip[0]+.066,tip[1]*.87,tip[2]+.019),(.053,.059),ivory))
    if species == "d51":
        # Overlapping cinder-dark plates protect the shoulder and upper back.
        for i in range(5):
            x = .33-i*.17+shift
            z = .86-i*.014+bob
            extras.append(ball(x,0,z,.112,.157-i*.009,.063,armor,(-.62,0,1)))
            extras.append(ball(x-.076,0,z+.027,.027,.137-i*.008,.033,ribs,(-.6,0,1)))
            for side in (-1,1):
                extras.append(ball(x+.009,side*(.135-i*.008),z-.028,.033,.020,.037,ear))
        for side in (-1,1):
            y = side*.15
            extras.append(ball(.29+shift,y,.67+bob,.136,.076,.149,armor))
            extras.append(segment(p(.18+shift,y*1.28,.73+bob),
                                  p(.34+shift,y*1.30,.61+bob),(.023,.021),ribs))
            extras.append(segment(p(.20+shift,y*1.30,.72+bob),
                                  p(.33+shift,y*1.31,.62+bob),(.012,.012),ear))
            for i in range(3):
                extras.append(ball(.33+shift-i*.06,y*1.36,.74+bob-i*.038,.024,.018,.024,armor))
    if species == "l29":
        for side in (-1,1):
            for i in range(3):
                x = -.07-i*.16
                extras.append(segment(p(x,side*.08,.78),p(x-.27,side*(.20+sweep*.3),.66-i*.054),(.028,.032),armor))
    if drake:
        for i in range(9):
            x = .52-i*.155+shift*.5
            z = .92-i*.017+bob
            extras.append(ball(x,0,z,.085,.065,.051 if i<4 else .037,ribs,(-.60,0,1)))
        for side in (-1,1):
            lift = attack*.17-anticipation*.07+.07*math.sin((phase or 0)*math.tau)
            root = Vector(p(.22+shift,side*.115,.76+bob))
            elbow = Vector(p(.33,side*.24,.96+lift))
            wrist = Vector(p(.11,side*(.40+lift),1.10+lift))
            outer = Vector(p(-.61,side*(.55+lift),.95+lift))
            middle = Vector(p(-.68,side*(.40+lift*.62),.77+lift*.64))
            inner = Vector(p(-.52,side*(.26+lift*.32),.65+lift*.29))
            cuff = Vector(p(-.16,side*.15,.69+bob))
            # The trailing edge bows inward between each wing finger.
            def scallop(a,b,depth):
                return [a.lerp(b,t).lerp(wrist,depth*math.sin(math.pi*t)) for t in (.25,.5,.75)]
            border = [root,root.lerp(elbow,.43),elbow,elbow.lerp(wrist,.54),wrist,
                      wrist.lerp(outer,.42),wrist.lerp(outer,.80),outer,
                      *scallop(outer,middle,.18),middle,*scallop(middle,inner,.21),
                      inner,*scallop(inner,cuff,.22),cuff]
            center = wrist.lerp(inner,.38) + Vector((0,0,.058))
            extras.append(panel([*border,center],membrane,.017))
            for a,b,width in [(root,elbow,.053),(elbow,wrist,.039)]:
                extras.append(segment(a,b,(width,width*.78),coat))
            for end,width in [(outer,.034),(middle,.026),(inner,.024),(cuff,.020)]:
                arch = wrist.lerp(end,.53)+Vector((0,0,.047))
                extras.append(segment(wrist,arch,(width,width*.77),ribs))
                extras.append(segment(arch,end,(width*.57,width*.52),ribs))
            extras.append(segment(p(head_x-.065,side*.069,head_z+.081),
                                  p(head_x-.28,side*.112,head_z+.214),(.036,.032),ivory))
            for i in range(3):
                extras.append(ball(head_x-.04-i*.061,side*.102,head_z+.06+i*.007,
                                   .051,.027,.033,ribs,(-.58,side*.22,1)))
    model = fuse(body, coat)
    if wolf:
        bpy.context.view_layer.update()
        extras.append(guard_hairs(model,coat))
    for obj in [model,*extras]:
        obj.parent = facing


def area(name, point, energy, tint, size):
    data = bpy.data.lights.new(name,"AREA")
    data.energy = energy
    data.color = tint
    data.shape = 'DISK'
    data.size = size
    ob = bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(ob)
    ob.location = point
    ob.rotation_euler = (Vector((0,0,.48))-ob.location).to_track_quat('-Z','Y').to_euler()


def render(root, species, preview):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.eevee.taa_render_samples = 12
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = 'RGBA'
    size = 232 if species == "a2" else 224 if species in OVERSCAN else 192
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new('Environment')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value = (.23,.25,.29,1)
    scene.world.node_tree.nodes.get('Background').inputs[1].default_value = .35
    scene.view_settings.view_transform = 'AgX'
    camera = bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'))
    bpy.context.collection.objects.link(camera)
    focus = Vector((0,0,.38))
    camera.location = focus + Vector((0,-5,5/math.sqrt(3)))
    camera.rotation_euler = (focus-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 2.68 * size / 192
    scene.camera = camera
    area('Key',(-3,-4,6),560,(1,.88,.76),3)
    area('Fill',(3,-2,2),170,(.78,.85,1),4)
    area('Rim',(0,4,4),285,(.9,.93,1),3)
    facing = bpy.data.objects.new('Bearing',None)
    bpy.context.collection.objects.link(facing)
    _,_,_,_,tint,muzzle = SPECIES[species]
    ear = material("Ear and patina","#d47847" if species == "d51" else "#94584c")
    if species == "d51":
        shader = ear.node_tree.nodes.get("Principled BSDF")
        shader.inputs["Emission Color"].default_value = color("#b94318")
        shader.inputs["Emission Strength"].default_value = .65
    armor = textured_finish("Hammered soot iron","#594f53",facing,(8,11,10),.57,.63) if species == "d51" else material("Shadow tendrils","#4a3940",.56)
    membranes = textured_finish("Mottled wing","#77774a",facing,(4,11,9),.85) if species == "l13" else None
    ribs = textured_finish("Wing ribs and spines","#8b9662",facing,(5,9,12),.76) if species == "l13" else material("Tempered iron edges","#84736e",.49)
    mats = (coat_shader(tint,species,facing), material("Muzzle",muzzle),material("Nose and paw","#252327",.58),
            ear,material("Ivory","#ded3ba"),material("Iris","#e1b053" if species=="l13" else "#ac813d",.47),
            armor,membranes,ribs)
    states = [(None,0,0,0)] + [(i/8,0,0,0) for i in range(8)]
    if species not in ("a2","a4"):
        states += [(None,t,0,t*.72) for t in (.2,.45,.75,1)]
        states += [(None,0,t,j) for t,j in [(1,.26),(.82,.01),(.53,.14),(.20,.08)]]
    destination = root / species
    destination.mkdir(parents=True,exist_ok=True)
    for index, state in enumerate(states):
        if preview and index not in (0,2,4,12,13):
            continue
        facing.rotation_euler.z = 0
        sculpt(species,*state,facing,mats)
        for bearing in range(8):
            if preview and bearing not in (0,1,2,3,4,6):
                continue
            path = destination / f"{bearing}-{index:02}.png"
            if not path.exists():
                facing.rotation_euler.z = math.radians(-90-45*bearing)
                scene.render.filepath = str(path)
                bpy.ops.render.render(write_still=True)
        for obj in list(facing.children):
            bpy.data.objects.remove(obj,do_unlink=True)
        for mesh in list(bpy.data.meshes):
            if mesh.users == 0:
                bpy.data.meshes.remove(mesh)


if __name__ == "__main__":
    output, species, *options = sys.argv[sys.argv.index("--")+1:]
    render(Path(output).resolve(),species,"preview" in options)
