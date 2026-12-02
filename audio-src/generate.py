#!/usr/bin/env python3
"""Deterministic game cues. Standard library only; thirty-five original physical-model cues.

The two damage cues adapt bundled SFXMint-generated CC0 takes. Their checksums,
licenses and generation provenance are recorded in sources/manifest.json; regeneration needs no network.
Writes WAV originals next to this file; npm run sons turns them into the MP3s in public/audio/.

Actions use different materials, envelopes and rhythms. Playback pitch variation is
only a finishing detail, not the source of their identity.
"""
from pathlib import Path
from functools import lru_cache
import array
import hashlib
import json
import math
import random
import sys
import wave

RATE = 44100
OUT = Path(__file__).resolve().parent
TAU = math.tau


def add_texture(buf, start, duration, band, amplitude, seed, envelope):
    """Band-limited friction, independently seeded for each material and layer."""
    rng = random.Random(seed)
    low = high = smooth = rounded = 0.0
    a = 1 - math.exp(-TAU * band[0] / RATE)
    b = 1 - math.exp(-TAU * band[1] / RATE)
    offset = round(start * RATE)
    for i in range(min(round(duration * RATE), len(buf) - offset)):
        sample = rng.uniform(-1, 1)
        high += b * (sample - high)
        smooth += b * (high - smooth)
        rounded += b * (smooth - rounded)
        low += a * (rounded - low)
        buf[offset + i] += (rounded - low) * amplitude * envelope(i / RATE)


def add_modes(buf, start, modes, amplitude=1.0, attack=.002):
    """Damped resonances: each material supplies its own frequencies and decay."""
    offset = round(start * RATE)
    for i in range(len(buf) - offset):
        t = i / RATE
        buf[offset + i] += amplitude * min(1, t / attack) * sum(
            weight * math.sin(TAU * frequency * t) * math.exp(-t / decay)
            for frequency, weight, decay in modes)


def add_drum(buf, start, frequency, sweep, decay, amplitude):
    offset = round(start * RATE)
    for i in range(len(buf) - offset):
        t = i / RATE
        phase = TAU * (frequency * t + sweep * .025 * (1 - math.exp(-t / .025)))
        buf[offset + i] += amplitude * math.sin(phase) * math.exp(-t / decay) * min(1, t / .003)


def bell(t, center, width):
    return math.exp(-((t - center) / width) ** 2)


def draw(buf):
    # Two uneven paper strokes, fine corrugation and a tiny edge flick. No tone.
    add_texture(buf, 0, .28, (1050, 6300), 1.3, 101,
                lambda t: (bell(t, .055, .035) + .60 * bell(t, .17, .055)) * (.72 + .28 * math.sin(TAU * 83 * t) ** 2))
    add_texture(buf, .205, .055, (1800, 7700), .24, 102, lambda t: math.exp(-t / .009))


def placement(buf):
    # Leather on a felt-covered table, deliberately short and quiet.
    add_texture(buf, 0, .10, (160, 1600), .9, 201, lambda t: math.exp(-t / .025))
    add_modes(buf, .004, [(178, .55, .027), (306, .19, .018), (487, .07, .011)])


def land(buf):
    # Broad wooden contact followed by a small, separate stone tick.
    add_modes(buf, 0, [(94, 1, .095), (173, .32, .052), (281, .13, .030)])
    add_texture(buf, 0, .12, (65, 950), 1.25, 301, lambda t: math.exp(-t / .035))
    add_modes(buf, .085, [(710, .22, .025), (1193, .12, .014)], attack=.001)
    add_texture(buf, .07, .16, (800, 3000), .22, 302, lambda t: bell(t, .035, .025))


def cast(buf):
    # A short staff-like strike anchors the growing air and glass/metal fifth.
    add_drum(buf, .025, 126, 24, .045, .57)
    add_modes(buf, .025, [(221, .16, .035), (487, .08, .023)], attack=.002)
    add_texture(buf, .025, .08, (140, 1500), .30, 403, lambda t: math.exp(-t / .016))
    add_texture(buf, 0, .46, (450, 4300), .85, 401, lambda t: bell(t, .18, .11))
    add_modes(buf, .19, [(659.25, .36, .23), (987.77, .23, .25), (1760, .055, .10)], attack=.055)
    add_modes(buf, .29, [(1318.5, .08, .17), (1975.5, .025, .11)], attack=.045)


@lru_cache(maxsize=2)
def damage_source(cue):
    """Use only the exact licensed source recorded with the repository."""
    source = json.loads((OUT / 'sources/manifest.json').read_text())['sources'][cue]
    path = OUT / 'sources' / source['file']
    data = path.read_bytes()
    if source['license'] != 'CC0-1.0' or hashlib.sha256(data).hexdigest() != source['sha256']:
        raise ValueError('Damage source license/checksum does not match its manifest')
    with wave.open(str(path), 'rb') as wav:
        if wav.getframerate() != RATE or wav.getnchannels() != 2 or wav.getsampwidth() != 2:
            raise ValueError('Damage source must be stereo 44.1 kHz PCM16')
        pcm = array.array('h', wav.readframes(wav.getnframes()))
    if sys.byteorder != 'little':
        pcm.byteswap()
    mono = [(pcm[i] + pcm[i + 1]) / 65534 for i in range(0, len(pcm), 2)]
    # Remove pre-roll, retaining 1 ms before the first meaningful transient.
    peak = max(map(abs, mono))
    onset = next(i for i, sample in enumerate(mono) if abs(sample) >= peak * .025)
    return mono[max(0, onset - round(.001 * RATE)):]


def add_explosion(buf, cue, speed, cutoff, decay, amplitude):
    source = damage_source(cue)
    a = 1 - math.exp(-TAU * cutoff / RATE)
    filtered = smooth = 0.0
    for i in range(len(buf)):
        position = i * speed
        at = int(position)
        if at + 1 >= len(source):
            break
        sample = source[at] + (source[at + 1] - source[at]) * (position - at)
        filtered += a * (sample - filtered)
        smooth += a * (filtered - smooth)
        t = i / RATE
        tail = min(1, (len(buf) - i - 1) / (RATE * .12))
        buf[i] += smooth * math.exp(-t / decay) * tail * amplitude


def creature_hit(buf):
    # Fast, dry little explosion; the source burst supplies the material.
    add_explosion(buf, 'creature', speed=1.65, cutoff=4400, decay=.22, amplitude=1.8)
    add_drum(buf, 0, 116, 46, .026, .08)


def your_turn(buf):
    # Three rising drum/wood strikes, ending in bronze: short-short-emphatic.
    for start, note, amplitude, seed in [(0, 88, .62, 601), (.105, 118, .72, 602), (.255, 164, 1, 603)]:
        add_drum(buf, start, note, 30, .085, amplitude)
        add_modes(buf, start, [(note * 2.1, .23, .050), (note * 3.7, .09, .025)], amplitude)
        add_texture(buf, start, .095, (160, 1900), .33 * amplitude, seed, lambda t: math.exp(-t / .018))
    add_modes(buf, .255, [(392, .28, .17), (653, .13, .11), (1081, .05, .065)], attack=.003)


def wing(buf):
    add_texture(buf, 0, .51, (180, 1700), 1, 701,
                lambda t: bell(t, .12, .065) + .62 * bell(t, .31, .085))


def player_hit(buf):
    # Slower blast with low body and a brief rumble; never used for life payment.
    add_explosion(buf, 'player', speed=.82, cutoff=2900, decay=.48, amplitude=1.6)
    add_drum(buf, .012, 44, 29, .14, .12)
    add_modes(buf, .012, [(98, .07, .13), (151, .025, .08)], attack=.004)


def opponent_turn(buf):
    # Two slower descending war-drum strikes; a dull shield edge, no melody.
    for start, note, amplitude, seed in [(0, 73, .76, 901), (.31, 51, 1, 902)]:
        add_drum(buf, start, note, 37, .145, amplitude)
        add_modes(buf, start, [(note * 2.2, .33, .11), (note * 3.9, .13, .065)], amplitude)
        add_texture(buf, start, .13, (70, 1250), .55 * amplitude, seed, lambda t: math.exp(-t / .028))
    add_modes(buf, .31, [(307, .11, .055), (519, .045, .035)], attack=.002)


def ability(buf):
    # Uneven ratchet teeth and a spring latch: three dry mechanical transients.
    for start, amplitude, seed in [(0, .75, 1001), (.046, .50, 1002), (.123, 1, 1003)]:
        add_texture(buf, start, .044, (850, 3900), amplitude, seed, lambda t: math.exp(-t / .006))
        add_modes(buf, start, [(1260, .12, .009), (1860, .065, .006)], amplitude, attack=.001)
    add_modes(buf, .123, [(395, .13, .032)], attack=.001)


def resolved(buf):
    # A fabric/air settling gesture, not a repeated bell after every spell.
    add_texture(buf, 0, .25, (160, 1900), .8, 1101,
                lambda t: bell(t, .045, .028) + .23 * bell(t, .13, .045))


def countered(buf):
    # Inward suction ends in a dry glass cut, without a descending beep.
    add_texture(buf, 0, .18, (600, 4600), .8, 1201, lambda t: (t / .18) ** 1.6)
    add_texture(buf, .18, .07, (1600, 6500), .8, 1202, lambda t: math.exp(-t / .009))
    add_modes(buf, .18, [(1680, .13, .015), (2715, .06, .010)], attack=.001)


def attack(buf):
    # Forward cloth-and-air rush, increasing movement instead of an impact.
    add_texture(buf, 0, .40, (130, 2600), 1, 1301,
                lambda t: bell(t, .235, .095) * (.80 + .20 * math.sin(TAU * (13 * t + 32 * t * t))))
    add_texture(buf, .09, .22, (2200, 5200), .16, 1302, lambda t: bell(t, .145, .05))


def block(buf):
    # Shield edge: bright inharmonic plate with a wooden contact underneath.
    add_modes(buf, 0, [(541, .50, .12), (913, .31, .10), (1478, .20, .075), (2123, .11, .05)], attack=.0015)
    add_modes(buf, 0, [(158, .20, .028)], attack=.002)
    add_texture(buf, 0, .06, (600, 4400), .6, 1401, lambda t: math.exp(-t / .008))


def heal(buf):
    # Rising glass chimes over a soft breath: gain, not a hit.
    for start, note, amplitude in [(0, 784, .55), (.075, 988, .7), (.15, 1319, 1)]:
        add_modes(buf, start, [(note, .45, .32), (note * 2.01, .14, .18), (note * 3.02, .05, .09)], amplitude, attack=.006)
    add_texture(buf, 0, .45, (1800, 7000), .08, 1501, lambda t: bell(t, .14, .1))


def poison(buf):
    # Thick bubbles: low wobbling drops with a wet hiss, slower than any hit.
    for start, note, amplitude in [(0, 140, .8), (.11, 118, .65), (.2, 162, .5), (.33, 104, .7)]:
        add_drum(buf, start, note, -22, .07, amplitude)
        add_modes(buf, start, [(note * 3.1, .18, .03)], amplitude, attack=.004)
    add_texture(buf, 0, .5, (300, 2200), .22, 1601, lambda t: bell(t, .22, .16))


def shield(buf):
    # A ward absorbing the blow: bright ringing plate that swells, then fades without a body impact.
    add_texture(buf, 0, .09, (900, 5000), .5, 1701, lambda t: math.exp(-t / .012))
    add_modes(buf, 0, [(1046, .4, .28), (1568, .3, .22), (2349, .16, .14), (3136, .07, .08)], attack=.004)
    add_modes(buf, .02, [(523, .16, .3)], attack=.03)


def shatter(buf):
    # Destroyed: a crack, then many small bright shards falling and a gritty crumble.
    add_texture(buf, 0, .05, (700, 6500), 1, 1801, lambda t: math.exp(-t / .007))
    add_modes(buf, 0, [(220, .25, .05)], attack=.001)
    rng = random.Random(1802)
    for i in range(14):
        start = .03 + rng.uniform(0, .38) * (i / 14) ** .6
        frequency = rng.uniform(2200, 5200)
        add_modes(buf, start, [(frequency, .09, .025), (frequency * 1.47, .04, .015)], rng.uniform(.4, 1), attack=.0008)
    add_texture(buf, .04, .45, (400, 3000), .22, 1803, lambda t: math.exp(-t / .16))


def untap(buf):
    # Cards turned back upright on felt: three quick leather swivels, the last one settling.
    for start, amplitude, seed in [(0, .7, 1901), (.07, .85, 1902), (.15, 1, 1903)]:
        add_texture(buf, start, .09, (500, 3400), amplitude, seed, lambda t: bell(t, .03, .016))
        add_modes(buf, start + .045, [(260, .16, .022), (430, .06, .014)], amplitude, attack=.002)


def sneak(buf):
    # A low, fast cloak rush and a soft landing: something slips into the fight.
    add_texture(buf, 0, .22, (120, 1400), 1, 2001, lambda t: bell(t, .1, .045))
    add_texture(buf, .02, .12, (2500, 6500), .14, 2002, lambda t: bell(t, .06, .025))
    add_modes(buf, .19, [(150, .5, .04), (262, .16, .025)], attack=.003)
    add_texture(buf, .19, .07, (180, 1600), .45, 2003, lambda t: math.exp(-t / .018))


def blink(buf):
    # Out and back: a glass shimmer swells away, then returns brighter.
    add_texture(buf, 0, .2, (1600, 7000), .7, 2101, lambda t: bell(t, .07, .04))
    add_modes(buf, .02, [(1567.98, .25, .09), (2349.3, .12, .06)], attack=.03)
    add_texture(buf, .2, .22, (1300, 6500), .7, 2102, lambda t: bell(t, .09, .045))
    add_modes(buf, .24, [(2093, .3, .2), (3136, .12, .13), (4186, .04, .07)], attack=.01)


def bounce(buf):
    # Swept back up the table and snapped into the hand.
    add_texture(buf, 0, .2, (300, 2600), 1, 2201,
                lambda t: (t / .2) ** 1.4 * min(1, (.2 - t) / .02))
    add_texture(buf, .2, .05, (1600, 7200), .55, 2202, lambda t: math.exp(-t / .008))
    add_modes(buf, .2, [(520, .1, .02)], attack=.001)


def exile(buf):
    # Drawn away into nothing: rising airy hiss and a pale glass tone that fades upward.
    add_texture(buf, 0, .55, (900, 6000), .8, 2301, lambda t: bell(t, .14, .1) * math.exp(-t / .3))
    for start, frequency, amplitude in [(0, 880, .22), (.08, 1318.5, .16), (.16, 1975.5, .1)]:
        add_modes(buf, start, [(frequency, amplitude, .2), (frequency * 2.01, amplitude * .3, .1)], attack=.05)


def sacrifice(buf):
    # Laid on a stone altar: a heavy dull contact, a low resonance and a breath of ember.
    add_drum(buf, 0, 62, 26, .12, .9)
    add_modes(buf, 0, [(118, .35, .22), (171, .18, .16), (247, .07, .09)], attack=.004)
    add_texture(buf, 0, .1, (80, 1100), .8, 2401, lambda t: math.exp(-t / .03))
    add_texture(buf, .08, .45, (1200, 5200), .16, 2402, lambda t: bell(t, .14, .12))


def life_loss(buf):
    # Life slipping away: two hollow wooden tones, falling, no impact.
    for start, note, amplitude in [(0, 330, .8), (.12, 247, 1)]:
        add_modes(buf, start, [(note, .45, .11), (note * 2.4, .1, .04)], amplitude, attack=.006)
        add_texture(buf, start, .05, (300, 2400), .18 * amplitude, 2501 + round(start * 100), lambda t: math.exp(-t / .012))


def shuffle(buf):
    # A riffle: paper edges falling ever faster, then the bridge pushing the halves together.
    rng = random.Random(2601)
    at, gap = 0.0, .032
    for i in range(22):
        add_texture(buf, at, .018, (1400, 7400), .55 + .25 * rng.random(), 2610 + i, lambda t: math.exp(-t / .0035))
        at += gap * rng.uniform(.8, 1.15)
        gap *= .94
    add_texture(buf, at + .03, .22, (500, 4200), .9, 2602, lambda t: bell(t, .08, .05))
    add_modes(buf, at + .2, [(190, .25, .03)], attack=.002)


def victory(buf):
    # Struck bronze, rising through a major triad to a held chord.
    for start, note, amplitude in [(0, 392, .6), (.13, 493.88, .7), (.26, 587.33, .8)]:
        add_drum(buf, start, 90, 30, .07, .35 * amplitude)
        add_modes(buf, start, [(note, .45, .22), (note * 2.0, .12, .12), (note * 3.01, .05, .06)], amplitude, attack=.003)
    add_drum(buf, .42, 70, 34, .16, .7)
    for note, amplitude in [(783.99, .5), (987.77, .35), (1174.66, .3), (392, .3)]:
        add_modes(buf, .42, [(note, amplitude, .6), (note * 2.01, amplitude * .2, .25)], attack=.006)
    add_texture(buf, .42, .5, (2000, 7000), .1, 2701, lambda t: bell(t, .12, .12))


def defeat(buf):
    # Two slow, falling drum strokes under a dull bronze minor third that sinks away.
    for start, note, amplitude in [(0, 70, .8), (.36, 48, 1)]:
        add_drum(buf, start, note, 30, .2, amplitude)
        add_texture(buf, start, .14, (60, 900), .5 * amplitude, 2801 + round(start * 10), lambda t: math.exp(-t / .04))
    add_modes(buf, 0, [(220, .3, .3), (261.63, .2, .26)], attack=.01)
    add_modes(buf, .36, [(146.83, .35, .55), (174.61, .25, .45), (293.66, .07, .2)], attack=.01)


def counter(buf):
    # A glass bead set on the card, then a second, higher one: something was added, and it helps.
    for start, base, amplitude, seed in [(0, 1760, .8, 2901), (.07, 2349, 1, 2902)]:
        add_texture(buf, start, .03, (1800, 7000), .5 * amplitude, seed, lambda t: math.exp(-t / .004))
        add_modes(buf, start, [(base, .3, .07), (base * 2.71, .1, .03)], amplitude, attack=.0008)


def counter_bad(buf):
    # The same bead in dull clay, the second one lower: something was added, and it hurts.
    for start, base, amplitude, seed in [(0, 415, .85, 3001), (.08, 311, 1, 3002)]:
        add_texture(buf, start, .04, (250, 2200), .6 * amplitude, seed, lambda t: math.exp(-t / .008))
        add_modes(buf, start, [(base, .35, .06), (base * 2.3, .1, .025)], amplitude, attack=.0015)
    add_drum(buf, .08, 90, 20, .05, .3)



def walker(buf):
    # A planeswalker arrives: glass dust swells upward over a soft bronze hum, then lands on a bright open chord.
    add_texture(buf, 0, .42, (2200, 8000), .55, 3101, lambda t: (t / .38) ** 1.5 * bell(t, .36, .14))
    for start, note, amplitude in [(.05, 1174.66, .35), (.13, 1479.98, .45), (.21, 1760, .55), (.29, 2349.32, .6)]:
        add_modes(buf, start, [(note, amplitude * .3, .12), (note * 2.01, amplitude * .08, .06)], attack=.004)
    add_modes(buf, 0, [(110, .22, .5), (164.81, .12, .42)], attack=.18)
    add_drum(buf, .36, 82, 18, .1, .3)
    for note, amplitude in [(587.33, .5), (880, .4), (1174.66, .32), (1479.98, .22), (293.66, .3)]:
        add_modes(buf, .36, [(note, amplitude, .42), (note * 2.01, amplitude * .15, .18)], attack=.005)
    add_texture(buf, .36, .45, (3000, 9000), .08, 3102, lambda t: bell(t, .1, .1))


def loyalty(buf):
    # A rune seal struck: crystal-bronze plate over a soft thump, then a quick upward glint.
    add_texture(buf, 0, .03, (1500, 7500), .55, 3201, lambda t: math.exp(-t / .005))
    add_drum(buf, 0, 140, 30, .04, .35)
    add_modes(buf, 0, [(783.99, .42, .3), (783.99 * 2.76, .2, .16), (783.99 * 4.07, .1, .08),
                       (196, .14, .2)], attack=.0012)
    for start, note, amplitude in [(.06, 2093, .35), (.1, 2637, .4), (.14, 3136, .45), (.18, 4186, .35)]:
        add_modes(buf, start, [(note, amplitude * .25, .1), (note * 1.5, amplitude * .06, .05)], attack=.002)
    add_texture(buf, .05, .3, (3000, 9000), .12, 3202, lambda t: bell(t, .12, .07))


def reminder(buf):
    # A fingernail on a glass, twice at the same pitch: asking for attention without the turn's fanfare.
    for start, seed in [(0, 3301), (.17, 3302)]:
        add_texture(buf, start, .02, (2000, 8000), .35, seed, lambda t: math.exp(-t / .003))
        add_modes(buf, start, [(1318.5, .35, .15), (1318.5 * 2.76, .08, .05)], attack=.001)


def alarm(buf):
    # A handbell rung hard three times, the bronze still ringing between strokes: time is up.
    for start, amplitude, seed in [(0, .85, 3401), (.24, .9, 3402), (.48, 1, 3403)]:
        add_texture(buf, start, .03, (1500, 7000), .5 * amplitude, seed, lambda t: math.exp(-t / .005))
        add_modes(buf, start, [(987.77, .4, .3), (987.77 * 2.42, .22, .18), (987.77 * 3.93, .1, .09),
                               (987.77 * .5, .12, .25)], amplitude, attack=.001)


def graveyard(buf):
    # A card slips off the edge and drops onto the pile: a short falling paper stroke and a dull landing.
    add_texture(buf, 0, .17, (600, 4200), 1, 3501, lambda t: bell(t, .06, .035) * (1 - t / .2))
    add_texture(buf, .15, .09, (110, 1100), .75, 3502, lambda t: math.exp(-t / .022))
    add_modes(buf, .15, [(124, .32, .06), (203, .1, .035)], attack=.003)


def equip(buf):
    # Metal fitted onto the card: a clank of plate and the click of a buckle closing.
    add_texture(buf, 0, .04, (900, 6000), .6, 3601, lambda t: math.exp(-t / .006))
    add_modes(buf, 0, [(612, .4, .09), (1031, .3, .07), (1693, .18, .05), (2417, .08, .03)], attack=.001)
    add_modes(buf, 0, [(142, .25, .04)], attack=.002)
    add_texture(buf, .14, .02, (2000, 8000), .5, 3602, lambda t: math.exp(-t / .003))
    add_modes(buf, .14, [(2310, .14, .015), (3420, .06, .01)], attack=.0008)


def dice(buf):
    # Bone dice tumbling on the felt: irregular knocks that slow down, then a last rock into place.
    rng = random.Random(3701)
    at, gap = 0.0, .035
    for i in range(8):
        f = rng.uniform(720, 1150)
        amplitude = 1 - i / 11
        add_modes(buf, at, [(f, .3, .018), (f * 2.3, .12, .01)], amplitude, attack=.0008)
        add_texture(buf, at, .015, (500, 4000), .35 * amplitude, 3710 + i, lambda t: math.exp(-t / .003))
        at += gap * rng.uniform(.75, 1.3)
        gap *= 1.16
    add_modes(buf, at, [(860, .14, .012)], attack=.0008)


def blocked(buf):
    # Something reaching out and stopped flat: a short breath rising, cut by a dull padded thud and a low muted ring.
    add_texture(buf, 0, .12, (500, 3200), .45, 3801, lambda t: (t / .12) ** 1.6)
    add_texture(buf, .11, .05, (90, 900), 1, 3802, lambda t: math.exp(-t / .012))
    add_drum(buf, .11, 96, 40, .07, .9)
    add_modes(buf, .11, [(233, .22, .09), (247, .18, .08), (371, .07, .04)], attack=.002)



def stack(buf):
    # A card slapped onto a pile: a dry paper snap over a soft wooden knock, and a thin glint of tension above it.
    add_texture(buf, 0, .045, (900, 5200), .9, 3901, lambda t: math.exp(-t / .008))
    add_drum(buf, .004, 150, 50, .05, .7)
    add_modes(buf, .004, [(300, .1, .03), (452, .05, .02)], attack=.001)
    add_modes(buf, .05, [(880, .05, .07), (1318.5, .04, .08)], attack=.02)


def stack_clear(buf):
    # The pile empties: a short exhale and a bright chord rolled upward, a held breath let go.
    add_texture(buf, 0, .3, (300, 2600), .45, 4001, lambda t: bell(t, .08, .06))
    for i, f in enumerate((523.25, 659.25, 783.99, 1046.5)):
        add_modes(buf, .06 + i * .045, [(f, .15 - i * .02, .32), (f * 2, .035, .18)], attack=.008)


# file, material, duration, peak, reflection amount, composer
DESIGNS = [
    ('01-card-draw', 'paper / two brushed strokes', .30, .28, 0, draw),
    ('02-card-play', 'leather / soft placement', .23, .25, 0, placement),
    ('03-land', 'wood then stone / double contact', .48, .44, .025, land),
    ('04-cast', 'staff strike then air and glass / grounded bloom', .88, .40, .10, cast),
    ('05-impact', 'SFXMint explosion / compact fiery burst', .46, .46, .015, creature_hit),
    ('06-turn', 'drum, wood and bronze / three rising strikes', .94, .44, .065, your_turn),
    ('07-wing', 'cloth and air / two flutters', .53, .25, .015, wing),
    ('08-player-hit', 'SFXMint explosion / deeper blast and short rumble', .92, .50, .045, player_hit),
    ('09-opponent-turn', 'war drum and dull shield / two descending strikes', 1.04, .46, .06, opponent_turn),
    ('10-ability', 'ratchet and latch / three irregular clicks', .29, .31, 0, ability),
    ('11-resolved', 'fabric and air / quiet settle', .27, .18, 0, resolved),
    ('12-countered', 'suction and glass cut / swell then snap', .37, .36, .015, countered),
    ('13-attack', 'leather and air / forward rush', .43, .35, .03, attack),
    ('14-block', 'shield plate / bright contact', .52, .40, .045, block),
    ('15-heal', 'glass chimes and breath / three rising notes', .62, .30, .04, heal),
    ('16-poison', 'wet bubbles / four low drops', .62, .34, .02, poison),
    ('17-shield', 'ringing ward plate / swell without impact', .60, .32, .05, shield),
    ('18-shatter', 'crack and falling shards / crumble', .58, .40, .03, shatter),
    ('19-untap', 'leather on felt / three swivels', .30, .24, 0, untap),
    ('20-sneak', 'cloak rush / soft landing', .32, .30, .02, sneak),
    ('21-blink', 'glass shimmer / out and back', .60, .28, .05, blink),
    ('22-bounce', 'air sweep / snap into hand', .30, .28, .01, bounce),
    ('23-exile', 'airy hiss and pale glass / fading up', .66, .26, .06, exile),
    ('24-sacrifice', 'stone altar / dull contact and ember', .62, .40, .04, sacrifice),
    ('25-life-loss', 'hollow wood / two falling tones', .40, .26, .02, life_loss),
    ('26-shuffle', 'paper riffle / bridge', .90, .28, .02, shuffle),
    ('27-victory', 'struck bronze / rising triad and chord', 1.50, .44, .08, victory),
    ('28-defeat', 'war drum and dull bronze / falling', 1.30, .44, .07, defeat),
    ('29-counter', 'glass beads on a card / two rising taps', .26, .24, .01, counter),
    ('30-counter-bad', 'clay beads on a card / two falling taps', .26, .26, .01, counter_bad),
    ('31-walker', 'glass swell and bronze / rising to a bright chord', .92, .34, .07, walker),
    ('32-loyalty', 'crystal-bronze seal / strike and rising glint', .70, .30, .04, loyalty),
    ('33-reminder', 'glass / two equal taps', .40, .24, .02, reminder),
    ('34-alarm', 'handbell / three hard strokes', 1.0, .42, .05, alarm),
    ('35-graveyard', 'paper fall / dull landing', .34, .26, .01, graveyard),
    ('36-equip', 'metal plate / clank and buckle', .32, .34, .02, equip),
    ('37-dice', 'bone dice on felt / slowing knocks', .62, .30, .01, dice),
    ('38-blocked', 'breath and padded wood / rise cut by a dull thud', .42, .34, .02, blocked),
    ('39-stack', 'card on a pile / paper snap, wood knock, thin glint', .26, .3, .02, stack),
    ('40-stack-clear', 'exhale and rolled bright chord', .62, .26, .04, stack_clear),
]


def render(name, material, duration, peak, room, compose, out=OUT, taps=((.029, 1), (.071, .45))):
    """taps: early reflections as (delay in seconds, share of room); themed packs bring their own space."""
    mono = [0.0] * round(duration * RATE)
    compose(mono)
    mean = sum(mono) / len(mono)
    mono = [(sample - mean) * min(1, i / (RATE * .002), (len(mono) - i - 1) / (RATE * .022))
            for i, sample in enumerate(mono)]
    channels = []
    for offset in [0, 97]:
        reflections = [(round(RATE * delay) + offset, room * share) for delay, share in taps]
        channels.append([(sample + sum(mono[i - d] * gain for d, gain in reflections if i >= d))
                         * min(1, (len(mono) - i - 1) / (RATE * .015)) for i, sample in enumerate(mono)])
    gain = peak / (max(abs(sample) for channel in channels for sample in channel) or 1)
    pcm = array.array('h', (round(sample * gain * 32767) for pair in zip(*channels) for sample in pair))
    rms = math.sqrt(sum((sample / 32767) ** 2 for sample in pcm) / len(pcm))
    clipped = sum(abs(sample) >= 32767 for sample in pcm)
    if sys.byteorder != 'little':
        pcm.byteswap()
    path = out / f'{name}.wav'
    with wave.open(str(path), 'wb') as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(RATE)
        wav.writeframes(pcm.tobytes())
    return {'file': path.name, 'material': material, 'durationSeconds': duration,
            'peakDbFS': round(20 * math.log10(peak), 2), 'rmsDbFS': round(20 * math.log10(rms), 2),
            'clippedSamples': clipped, 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}


if __name__ == '__main__':
    # Optional names render only those cues (the others stay byte-for-byte as they are).
    wanted = set(sys.argv[1:])
    for design in DESIGNS:
        if not wanted or design[0] in wanted:
            print(json.dumps(render(*design)))
