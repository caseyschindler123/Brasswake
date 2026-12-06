"""Per-body finishing for painted creature sprite transitions."""
from PIL import Image, ImageDraw

# Calibrated against the rest and attack cels at the same in-game magnification.
# Preserve the painted key light using a midtone lift and a separate contrast
# adjustment. Chroma offsets are approximately neutral in luminance.
# (midtone lift, contrast strength, warmth, registered attack scale)
ATTACK_FIT = {
    "b501": (10, .07, 4, 1),
    "k2": (16, .06, 5, 1.13),
    "k7": (12, .05, 5, 1),
    "l18": (14, .19, 7, 1),
    "l19": (23, .16, 8, 1),
    "l20": (28, .26, 20, 1.06),
    "l23": (24, .06, 2, 1.055),
    "l25": (14, .10, 4, 1),
}

ATTACK_FACING = {
    "b101": {d: (3, 0, 5, 1.13) for d in ("S", "N")},
    "b601": {d: (lift, 0, 4, 1) for d,lift in
             zip(("S","SW","W","N","NE","E","SE"),(14,8,10,17,5,11,7))},
    "b604": {d: (4, 0, 6, 1) for d in ("S", "W", "E")},
    "d31": {d: (10, .04, 4, 1) for d in ("S", "SW", "W", "NW")},
    "k8": {
        "S": (9, .05, 0, 1), "SW": (10, .05, 0, 1), "W": (7, 0, 0, 1),
        "NW": (-2, -.12, 2, 1), "N": (-2, -.12, 2, 1),
        "NE": (-8, -.22, 1, 1), "SE": (9, .05, 0, 1),
    },
    "l12": {d: (lift, 0, 0, 1) for d,lift in
            zip(("S","SW","W","NW","N","NE","E"),(10,12,19,15,3,6,12))},
    "l16": {d: (lift, .03, 2, 1) for d,lift in
            zip(("S","SW","W","NW","N","NE","E","SE"),(-8,16,-6,15,-9,14,-6,18))},
    "l22": {"N": (-4, 0, 0, 1.075), "NE": (-12, 0, 0, 1.12), "E": (-4, 0, 0, 1.14)},
    "rime-mammoth": {"S": (-5, 0, 0, 1), "N": (8, 0, 2, 1),
                     "NE": (9, 0, 0, 1), "SE": (13, 0, 0, 1)},
}

# Coordinates in the original Ashwing painted cels. Clean both bright
# islands and translucent fringes in front of the muzzle. The lower jaw
# and throat glow stay in the actor; the simulation draws the projectile.
ASHWING_EMBERS = {
    ("S", 3): ((92, 171), (123, 171), (123, 193), (92, 193)),
    ("S", 4): ((89, 190), (125, 190), (125, 216), (89, 216)),
    ("SW", 3): ((0, 115), (32, 109), (37, 120), (35, 151), (0, 155)),
    ("SW", 4): ((0, 125), (40, 125), (45, 129), (46, 142), (56, 145),
                (57, 170), (0, 174)),
    ("W", 3): ((0, 76), (30, 76), (32, 81), (40, 88), (42, 99), (42, 111), (0, 118)),
    ("W", 4): ((0, 72), (42, 72), (43, 85), (50, 92), (49, 112), (0, 118)),
    ("NW", 2): ((0, 37), (5, 37), (8, 40), (5, 43), (0, 43)),
    ("NW", 3): ((0, 0), (43, 0), (45, 37), (33, 49), (0, 54)),
    ("NW", 4): ((0, 0), (53, 0), (56, 42), (50, 52), (0, 55)),
    ("N", 3): ((71, 13), (111, 13), (111, 24), (71, 24)),
    ("NE", 3): ((216, 0), (247, 0), (247, 51), (216, 51)),
    ("NE", 4): ((208, 0), (254, 0), (254, 58), (208, 58)),
    ("E", 4): ((233, 66), (296, 66), (296, 99), (233, 99)),
    ("SE", 3): ((200, 118), (218, 118), (218, 155), (195, 155), (195, 149),
                (185, 149), (185, 123), (198, 123)),
    ("SE", 4): ((188, 129), (246, 129), (246, 171), (187, 171), (187, 147)),
}


def grade(image, lift, contrast, warmth, restore_red_cloth=False):
    graded = image.copy()
    rgb = graded.load()
    for y in range(graded.height):
        for x in range(graded.width):
            red, green, blue, alpha = rgb[x, y]
            if not alpha:
                continue
            luma = .213*red + .715*green + .072*blue
            midtone = min(1, luma / 58, (255-luma) / 95)
            adjustment = (lift + (luma-104)*contrast)*midtone
            tint = warmth * midtone
            if restore_red_cloth:
                # Pick out rust-red fabric and paint while preserving neutral
                # stones and the green patina between the shoulder plates.
                red_excess = red - green - .8 * max(0,green-blue)
                tint += min(18,max(0,red_excess-5)*1.1)*midtone
            channels = (red + adjustment + .59*tint, green + adjustment - .135*tint,
                        blue + adjustment - .41*tint)
            rgb[x, y] = tuple(max(0,min(255,round(channel))) for channel in channels) + (alpha,)
    return graded


def finish(id, key, image):
    action, direction, phase = key
    if action != "attack":
        return image, 1
    if id == "ashwing-dragon":
        ember = ASHWING_EMBERS.get((direction, phase))
        if ember:
            image = image.copy()
            ImageDraw.Draw(image).polygon(ember,fill=(0,0,0,0))
    fit = ATTACK_FACING.get(id, {}).get(direction, ATTACK_FIT.get(id))
    if id == "l16" and direction == "SW" and phase in (1,2):
        fit = (4, .03, 2, 1)
    if fit:
        lift, contrast, warmth, scale = fit
        return grade(image,lift,contrast,warmth,restore_red_cloth=id=="l20"), scale
    return image, 1
