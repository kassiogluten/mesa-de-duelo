#!/usr/bin/env python3
"""Themed sound packs. Standard library only, deterministic, original synthesis.

Each pack renders the same forty cues as the classic set (generate.py), with the same
file names, into audio-src/<pack>/, so the game swaps packs by folder. The styles are
evocations written from scratch: no sound comes from another game (Arena reuses only
the CC0 damage takes in sources/, as the classic set does).

Run: python audio-src/generate_packs.py [pack ...] [cue ...], then npm run sons (WAV -> public/audio/*.mp3).
"""
from pathlib import Path
import array
import json
import math
import random
import sys
import wave

from generate import RATE, TAU, OUT, add_texture, add_modes, add_drum, add_explosion, bell, render

FRAME = 1 / 60  # Chiptune pitch changes once per video frame.


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def wave_at(shape, phase, duty=.5):
    p = phase % 1
    if shape == 'square':
        return 1.0 if p < duty else -1.0
    if shape == 'tri':
        return 4 * abs(p - .5) - 1
    if shape == 'saw':
        return 2 * p - 1
    return math.sin(TAU * p)


def add_tone(buf, start, duration, f0, f1=None, shape='sine', amp=1.0, attack=.004, decay=None, release=.012,
             duty=.5, vibrato=(0, 0), tremolo=(0, 0), lowpass=None, frame=None):
    """A pitched voice gliding exponentially from f0 to f1; frame steps the glide like old consoles."""
    f1 = f1 or f0
    offset = round(start * RATE)
    a = 1 - math.exp(-TAU * lowpass / RATE) if lowpass else 1
    phase = low = lower = 0.0
    for i in range(min(round(duration * RATE), len(buf) - offset)):
        t = i / RATE
        at = t - t % frame if frame else t
        frequency = f0 * (f1 / f0) ** (at / duration)
        if vibrato[1]:
            frequency *= 1 + vibrato[1] * math.sin(TAU * vibrato[0] * t)
        phase += frequency / RATE
        envelope = min(1, t / attack, (duration - t) / release)
        if decay:
            envelope *= math.exp(-t / decay)
        if tremolo[1]:
            envelope *= 1 - tremolo[1] * (.5 + .5 * math.cos(TAU * tremolo[0] * t))
        sample = wave_at(shape, phase, duty)
        low += a * (sample - low)
        lower += a * (low - lower)
        buf[offset + i] += (lower if lowpass else sample) * amp * envelope


def add_notes(buf, start, notes, step, length=None, **voice):
    """A melody of MIDI notes, one per step; None rests."""
    for i, note in enumerate(notes):
        if note is not None:
            add_tone(buf, start + i * step, length or step, hz(note), **voice)


def add_noise8(buf, start, duration, rate0, rate1=None, amp=1.0, decay=None, seed=0, attack=.001):
    """Sample-and-hold noise, the chiptune noise channel: its clock sets the pitch of the hiss."""
    rng = random.Random(seed)
    rate1 = rate1 or rate0
    offset = round(start * RATE)
    held, clock = 0.0, 1.0
    for i in range(min(round(duration * RATE), len(buf) - offset)):
        t = i / RATE
        clock += rate0 * (rate1 / rate0) ** (t / duration) / RATE
        if clock >= 1:
            clock -= int(clock)
            held = rng.choice((-1.0, 1.0))
        envelope = min(1, t / attack, (duration - t) / .01) * (math.exp(-t / decay) if decay else 1)
        buf[offset + i] += held * amp * envelope


def add_sweep(buf, start, duration, band0, band1, amplitude, seed, envelope):
    """add_texture with a moving band: whooshes, charges and suction."""
    rng = random.Random(seed)
    low = high = smooth = 0.0
    offset = round(start * RATE)
    for i in range(min(round(duration * RATE), len(buf) - offset)):
        t = i / RATE
        x = t / duration
        a = 1 - math.exp(-TAU * band0[0] * (band1[0] / band0[0]) ** x / RATE)
        b = 1 - math.exp(-TAU * band0[1] * (band1[1] / band0[1]) ** x / RATE)
        high += b * (rng.uniform(-1, 1) - high)
        smooth += b * (high - smooth)
        low += a * (smooth - low)
        buf[offset + i] += (smooth - low) * amplitude * envelope(t)


def add_fm(buf, start, duration, carrier, ratio, index, amp=1.0, decay=.3, attack=.002, index_decay=None):
    """Two-operator FM: inharmonic ratios ring like bells and metal."""
    offset = round(start * RATE)
    for i in range(min(round(duration * RATE), len(buf) - offset)):
        t = i / RATE
        depth = index * (math.exp(-t / index_decay) if index_decay else 1)
        envelope = min(1, t / attack, (duration - t) / .015) * math.exp(-t / decay)
        buf[offset + i] += amp * envelope * math.sin(TAU * carrier * t + depth * math.sin(TAU * carrier * ratio * t))


def add_pluck(buf, start, frequency, amp=1.0, damping=.996, seed=0, brightness=1.0):
    """Karplus-Strong string; a lower brightness plucks with the thumb instead of a pick."""
    rng = random.Random(seed)
    period = max(2, round(RATE / frequency))
    line = [rng.uniform(-1, 1) for _ in range(period)]
    for k in range(1, period):
        line[k] = line[k - 1] + brightness * (line[k] - line[k - 1])
    mean = sum(line) / period
    line = [sample - mean for sample in line]
    offset = round(start * RATE)
    for i in range(len(buf) - offset):
        k = i % period
        current = line[k]
        line[k] = damping * .5 * (current + line[(k + 1) % period])
        buf[offset + i] += current * amp


def mallet(buf, start, note, amp=1.0, decay=.18):
    """Marimba bar: fundamental with the tuned fourth and tenth partials."""
    f = hz(note)
    add_modes(buf, start, [(f, 1, decay), (f * 3.98, .28, decay * .25), (f * 9.9, .06, decay * .1)], amp, attack=.001)


def coin(buf, start, base, amp=1.0, decay=.25):
    add_modes(buf, start, [(base, .5, decay), (base * 2.76, .3, decay * .7), (base * 5.40, .18, decay * .5),
                           (base * 8.93, .08, decay * .3)], amp, attack=.0008)


def wood(buf, start, base, amp=1.0, seed=0):
    add_modes(buf, start, [(base, .6, .06), (base * 2.3, .25, .03), (base * 3.9, .1, .015)], amp)
    add_texture(buf, start, .06, (base * .6, base * 9), .5 * amp, seed, lambda t: math.exp(-t / .012))


def glass(buf, start, base, amp=1.0, decay=.15):
    add_modes(buf, start, [(base, .4, decay), (base * 2.32, .25, decay * .66), (base * 4.1, .1, decay * .33)], amp, attack=.0008)


def shards(buf, start, count, span, band, seed, amp=1.0):
    rng = random.Random(seed)
    for i in range(count):
        at = start + rng.uniform(0, span) * (i / count) ** .6
        f = rng.uniform(*band)
        add_modes(buf, at, [(f, .09, .025), (f * 1.47, .04, .015)], rng.uniform(.4, 1) * amp, attack=.0008)


# 8 bits: pulse waves, a triangle bass and the noise channel; short melodic gestures.
def bits_draw(buf):
    add_notes(buf, 0, [88, 95], .045, shape='square', duty=.125, amp=.5, release=.006)


def bits_play(buf):
    add_tone(buf, 0, .09, hz(79), hz(67), shape='square', duty=.25, amp=.6, frame=FRAME)
    add_noise8(buf, 0, .04, 9000, amp=.25, decay=.01, seed=8001)


def bits_land(buf):
    add_tone(buf, 0, .28, 180, 50, shape='tri', amp=1, decay=.12, frame=FRAME)
    add_noise8(buf, 0, .09, 2500, 900, amp=.35, decay=.03, seed=8002)


def bits_cast(buf):
    add_notes(buf, 0, [72, 76, 79, 84, 88], .04, shape='square', duty=.25, amp=.45)
    add_tone(buf, .2, .38, hz(91), shape='square', duty=.125, amp=.35, decay=.15, vibrato=(9, .012))
    add_tone(buf, .2, .38, hz(79), shape='tri', amp=.4, decay=.18)


def bits_impact(buf):
    add_noise8(buf, 0, .3, 5000, 900, amp=.8, decay=.09, seed=8003)
    add_tone(buf, 0, .16, 320, 70, shape='square', amp=.35, decay=.06, frame=FRAME)


def bits_player_hit(buf):
    add_noise8(buf, 0, .7, 3500, 250, amp=.8, decay=.22, seed=8004)
    add_tone(buf, 0, .45, 160, 35, shape='tri', amp=.9, decay=.2, frame=FRAME)
    add_tone(buf, .02, .25, 240, 60, shape='square', duty=.25, amp=.25, decay=.1, frame=FRAME)


def bits_turn_self(buf):
    # Short-short-short-long fanfare, rising: your move.
    add_notes(buf, 0, [79, 84, 88], .085, length=.075, shape='square', amp=.42)
    add_tone(buf, .255, .45, hz(91), shape='square', amp=.42, decay=.3, vibrato=(7, .01))
    add_notes(buf, 0, [55, 60, 64], .085, length=.08, shape='tri', amp=.6)
    add_tone(buf, .255, .45, hz(67), shape='tri', amp=.6, decay=.3)


def bits_turn_opponent(buf):
    add_notes(buf, 0, [76, 72], .14, length=.12, shape='square', duty=.25, amp=.36)
    add_tone(buf, .28, .48, hz(69), shape='square', duty=.25, amp=.36, decay=.3, vibrato=(6, .012))
    add_notes(buf, 0, [52, 48], .14, length=.13, shape='tri', amp=.7)
    add_tone(buf, .28, .48, hz(45), shape='tri', amp=.7, decay=.3)


def bits_wing(buf):
    for start, seed in [(0, 8005), (.17, 8006)]:
        add_tone(buf, start, .11, 500, 1300, shape='square', duty=.125, amp=.25, decay=.06, frame=FRAME / 2)
        add_noise8(buf, start, .12, 6000, 12000, amp=.25, decay=.04, seed=seed)


def bits_ability(buf):
    add_notes(buf, 0, [93, None, 93, 98], .035, length=.03, shape='square', duty=.125, amp=.45)


def bits_resolved(buf):
    add_notes(buf, 0, [84, 91], .06, length=.07, shape='tri', amp=.7, decay=.06)


def bits_countered(buf):
    add_tone(buf, 0, .32, 1400, 120, shape='square', amp=.4, frame=FRAME)
    add_noise8(buf, .3, .06, 7000, amp=.3, decay=.015, seed=8007)


def bits_attack(buf):
    add_noise8(buf, 0, .32, 600, 7000, amp=.5, seed=8008, attack=.15)
    add_tone(buf, 0, .32, 180, 720, shape='square', duty=.25, amp=.3, attack=.12, frame=FRAME)


def bits_block(buf):
    add_tone(buf, 0, .25, hz(81), shape='square', amp=.3, decay=.07)
    add_tone(buf, 0, .25, hz(82), shape='square', duty=.25, amp=.3, decay=.07)
    add_noise8(buf, 0, .05, 11000, amp=.5, decay=.012, seed=8009)


def bits_heal(buf):
    add_notes(buf, 0, [84, 88, 91, 96], .06, length=.055, shape='square', duty=.25, amp=.35)
    add_tone(buf, .24, .32, hz(100), shape='square', duty=.125, amp=.28, decay=.14, vibrato=(10, .01))
    add_notes(buf, 0, [72, 76, 79, 84], .06, shape='tri', amp=.45)


def bits_poison(buf):
    for note, start in [(62, 0), (59, .13), (55, .26)]:
        add_tone(buf, start, .11, hz(note), hz(note - 5), shape='square', amp=.32, vibrato=(16, .04), frame=FRAME)
    add_noise8(buf, 0, .4, 700, 300, amp=.12, decay=.3, seed=8010)


def bits_shield(buf):
    add_tone(buf, 0, .5, hz(88), shape='square', duty=.25, amp=.28, attack=.02, decay=.25, tremolo=(18, .5))
    add_tone(buf, 0, .5, hz(95), shape='square', duty=.125, amp=.2, attack=.04, decay=.2, tremolo=(18, .5))
    add_tone(buf, 0, .5, hz(76), shape='tri', amp=.4, attack=.02, decay=.25)


def bits_shatter(buf):
    add_noise8(buf, 0, .14, 9000, 3000, amp=.7, decay=.04, seed=8011)
    rng = random.Random(8012)
    for i in range(9):
        note = rng.choice([96, 98, 100, 103, 105, 107]) - i
        add_tone(buf, .04 + i * .045, .04, hz(note), shape='square', duty=.125, amp=.25 * (1 - i / 12), decay=.02)


# Fantasia: harp, bells, brass calls and choir pads in a large hall.
def fantasy_draw(buf):
    add_texture(buf, 0, .22, (900, 5200), 1, 9101, lambda t: bell(t, .07, .04) + .4 * bell(t, .15, .04))
    add_fm(buf, .08, .4, hz(100), 3.5, 1.1, amp=.22, decay=.12, index_decay=.05)


def fantasy_play(buf):
    add_modes(buf, 0, [(150, .5, .04), (260, .2, .025)])
    add_texture(buf, 0, .08, (150, 1500), .7, 9102, lambda t: math.exp(-t / .02))
    add_pluck(buf, .01, hz(67), amp=.35, damping=.995, seed=9103, brightness=.5)


def fantasy_land(buf):
    add_drum(buf, 0, 70, 30, .14, .9)
    add_texture(buf, 0, .15, (60, 900), 1, 9104, lambda t: math.exp(-t / .05))
    for note in (45, 52, 57):
        add_tone(buf, .02, .55, hz(note), amp=.18, attack=.08, decay=.25)


def fantasy_cast(buf):
    # Harp glissando on a pentatonic scale, then a bell bloom.
    for i, note in enumerate([62, 64, 67, 69, 71, 74, 76, 79]):
        add_pluck(buf, i * .028, hz(note), amp=.3, damping=.996, seed=9110 + i, brightness=.6)
    add_fm(buf, .24, .6, hz(86), 3.5, 1.4, amp=.3, decay=.25, index_decay=.1)
    add_fm(buf, .26, .6, hz(93), 3.5, 1.0, amp=.18, decay=.2, index_decay=.08)
    add_sweep(buf, 0, .5, (400, 2000), (1500, 7000), .35, 9105, lambda t: bell(t, .25, .14))


def fantasy_impact(buf):
    add_drum(buf, 0, 95, 60, .06, .7)
    add_texture(buf, 0, .3, (300, 4800), 1, 9106, lambda t: math.exp(-t / .05))
    add_fm(buf, 0, .4, 420, 1.41, 3, amp=.25, decay=.1, index_decay=.04)


def fantasy_player_hit(buf):
    add_drum(buf, 0, 48, 50, .2, 1)
    add_texture(buf, 0, .6, (80, 2600), 1.1, 9107, lambda t: math.exp(-t / .13))
    add_fm(buf, 0, .7, 110, 1.73, 4, amp=.25, decay=.2, index_decay=.1)


def fantasy_turn_self(buf):
    # A brass call rising D-A-D, over a timpani stroke on the last note.
    for start, note, length in [(0, 62, .12), (.13, 69, .12), (.26, 74, .55)]:
        add_tone(buf, start, length, hz(note), shape='saw', amp=.35, attack=.025, decay=.6, lowpass=1400)
        add_tone(buf, start, length, hz(note - 12), shape='saw', amp=.2, attack=.03, decay=.6, lowpass=700)
    add_fm(buf, .26, .6, hz(86), 3.5, 1.0, amp=.12, decay=.25, index_decay=.1)
    add_drum(buf, .26, 80, 25, .12, .4)


def fantasy_turn_opponent(buf):
    # Low horns falling a half step, with heavy drums: something stirs across the table.
    for start, note, length in [(0, 45, .3), (.32, 44, .62)]:
        add_tone(buf, start, length, hz(note), shape='saw', amp=.4, attack=.06, decay=.7, lowpass=600)
        add_tone(buf, start, length, hz(note + 3), shape='saw', amp=.2, attack=.08, decay=.7, lowpass=500)
    add_drum(buf, 0, 55, 30, .2, .6)
    add_drum(buf, .32, 45, 30, .25, .8)


def fantasy_wing(buf):
    add_texture(buf, 0, .5, (200, 2000), 1, 9108, lambda t: bell(t, .11, .06) + .6 * bell(t, .3, .08))
    for i, note in enumerate([96, 100, 103]):
        add_fm(buf, .05 + i * .07, .35, hz(note), 3.5, .8, amp=.08, decay=.1)


def fantasy_ability(buf):
    add_fm(buf, 0, .5, hz(81), 2.0, 1.5, amp=.35, decay=.18, index_decay=.05)
    add_fm(buf, .06, .5, hz(88), 2.0, 1.2, amp=.3, decay=.16, index_decay=.05)
    add_texture(buf, 0, .03, (2000, 8000), .4, 9109, lambda t: math.exp(-t / .005))


def fantasy_resolved(buf):
    for i, note in enumerate([93, 88]):
        add_fm(buf, i * .06, .3, hz(note), 3.5, .7, amp=.2, decay=.09)
    add_texture(buf, 0, .2, (2000, 7000), .1, 9120, lambda t: bell(t, .05, .04))


def fantasy_countered(buf):
    # Magic drawn inward, then a dissonant bell cut short.
    add_sweep(buf, 0, .22, (3000, 7000), (300, 1500), .7, 9121, lambda t: (t / .22) ** 1.8)
    add_fm(buf, .22, .4, hz(78), 1.414, 3, amp=.3, decay=.08, index_decay=.03)
    add_fm(buf, .22, .4, hz(84), 1.414, 3, amp=.25, decay=.07, index_decay=.03)


def fantasy_attack(buf):
    add_sweep(buf, 0, .38, (200, 1200), (900, 5000), 1, 9122, lambda t: bell(t, .2, .08))
    add_modes(buf, .22, [(2400, .08, .2), (3610, .05, .15)], attack=.003)


def fantasy_block(buf):
    add_modes(buf, 0, [(1180, .4, .2), (1923, .3, .15), (2871, .2, .1), (4105, .1, .06)], attack=.001)
    add_texture(buf, 0, .04, (1000, 7000), .7, 9123, lambda t: math.exp(-t / .006))
    add_modes(buf, 0, [(240, .2, .03)])


def fantasy_heal(buf):
    for i, note in enumerate([67, 71, 74, 79, 83, 86]):
        add_pluck(buf, i * .05, hz(note), amp=.28, damping=.997, seed=9130 + i, brightness=.55)
    for note in (67, 71, 74):
        for detune in (-.004, .004):
            add_tone(buf, .05, .75, hz(note) * (1 + detune), amp=.07, attack=.2, release=.3)


def fantasy_poison(buf):
    for start, note, amplitude in [(0, 130, .7), (.12, 98, .6), (.22, 150, .5), (.36, 110, .65)]:
        add_drum(buf, start, note, -30, .06, amplitude)
    add_fm(buf, 0, .6, hz(50), 1.06, 2, amp=.2, decay=.25)
    add_texture(buf, 0, .55, (250, 1800), .25, 9131, lambda t: bell(t, .25, .17))


def fantasy_shield(buf):
    for note, amplitude in [(76, .25), (83, .18), (88, .12)]:
        add_tone(buf, 0, .7, hz(note), amp=amplitude, attack=.06, decay=.3, tremolo=(7, .35))
    add_fm(buf, 0, .5, hz(95), 3.5, 1, amp=.12, decay=.15)
    add_texture(buf, 0, .3, (1500, 6000), .2, 9132, lambda t: bell(t, .06, .05))


def fantasy_shatter(buf):
    add_texture(buf, 0, .05, (900, 7000), 1, 9133, lambda t: math.exp(-t / .008))
    shards(buf, .02, 16, .45, (2500, 6000), 9134, .9)
    for i, note in enumerate([100, 96, 93, 88]):
        add_fm(buf, .08 + i * .07, .4, hz(note), 3.5, .6, amp=.07, decay=.1)


# Aventura fofa: marimba, toy bells, bubbles, bonks and slide whistles.
def pop(buf, start, f0, f1, amp, duration=.05):
    add_tone(buf, start, duration, f0, f1, amp=amp, attack=.001, decay=duration / 3)


def cute_draw(buf):
    pop(buf, 0, 900, 1600, .5, .04)
    mallet(buf, .03, 96, .35, .12)


def cute_play(buf):
    pop(buf, 0, 700, 260, .8, .06)
    mallet(buf, 0, 72, .2, .1)


def cute_land(buf):
    mallet(buf, 0, 55, .8, .25)
    mallet(buf, .06, 62, .4, .2)
    add_tone(buf, 0, .25, 140, 90, amp=.3, decay=.1, vibrato=(28, .06))


def cute_cast(buf):
    for i, note in enumerate([84, 88, 91, 96]):
        mallet(buf, i * .055, note, .5, .2)
    rng = random.Random(10101)
    for i in range(6):
        add_fm(buf, .18 + i * .045, .25, hz(rng.choice([100, 103, 105, 108])), 2.0, .8, amp=.1, decay=.07)


def cute_impact(buf):
    # Cartoon bonk: a falling sine on a wooden knock.
    add_tone(buf, 0, .18, 700, 160, amp=.8, decay=.06)
    add_modes(buf, 0, [(480, .4, .03), (1100, .15, .015)])
    add_texture(buf, 0, .02, (1500, 6000), .4, 10102, lambda t: math.exp(-t / .004))


def cute_player_hit(buf):
    add_tone(buf, 0, .3, 500, 90, amp=.8, decay=.12)
    add_texture(buf, 0, .2, (200, 3000), 1, 10103, lambda t: math.exp(-t / .05))
    add_tone(buf, .08, .45, 1400, 500, amp=.25, attack=.02, decay=.3, vibrato=(6, .01))


def cute_turn_self(buf):
    for i, (note, decay) in enumerate([(72, .15), (76, .15), (79, .15), (84, .4)]):
        mallet(buf, i * .08, note, .6, decay)
    add_fm(buf, .24, .5, hz(96), 2.0, 1, amp=.15, decay=.2)


def cute_turn_opponent(buf):
    for start, note in [(0, 79), (.16, 72)]:
        mallet(buf, start, note, .55, .3)
        mallet(buf, start, note - 12, .4, .35)


def cute_wing(buf):
    for start in (0, .16):
        add_tone(buf, start, .12, 900, 1500, amp=.3, decay=.06, vibrato=(30, .05))
    add_texture(buf, 0, .35, (400, 3000), .25, 10104, lambda t: bell(t, .06, .04) + bell(t, .22, .04))


def cute_ability(buf):
    add_fm(buf, 0, .4, hz(93), 2.0, 1, amp=.4, decay=.15, index_decay=.05)
    add_texture(buf, 0, .02, (2000, 7000), .3, 10105, lambda t: math.exp(-t / .004))


def cute_resolved(buf):
    pop(buf, 0, 600, 1100, .5)
    pop(buf, .07, 800, 1400, .4)


def cute_countered(buf):
    add_tone(buf, 0, .35, 1600, 300, amp=.4, attack=.02, vibrato=(7, .015))
    add_texture(buf, .3, .15, (300, 3000), .7, 10106, lambda t: bell(t, .04, .03))


def cute_attack(buf):
    add_sweep(buf, 0, .25, (300, 1500), (1200, 6000), .6, 10107, lambda t: bell(t, .1, .05))
    add_tone(buf, .05, .18, 400, 1600, amp=.3, decay=.1)


def cute_block(buf):
    # A spring: pitch wobble that dies out.
    add_tone(buf, 0, .4, 200, 170, amp=.6, decay=.15, vibrato=(20, .15))
    add_modes(buf, 0, [(520, .4, .03), (1180, .15, .012)])


def cute_heal(buf):
    for i, note in enumerate([84, 88, 91, 96, 100]):
        add_fm(buf, i * .05, .4, hz(note), 2.0, .8, amp=.25, decay=.15)
    rng = random.Random(10108)
    for i in range(5):
        add_tone(buf, .25 + i * .04, .1, hz(rng.choice([103, 105, 108])), amp=.08, decay=.04)


def cute_poison(buf):
    for start, f in [(0, 420), (.13, 340), (.26, 280)]:
        add_tone(buf, start, .12, f, f * .6, amp=.5, decay=.06, vibrato=(25, .05))


def cute_shield(buf):
    add_tone(buf, 0, .5, hz(76), amp=.25, attack=.03, decay=.25, vibrato=(5, .02), tremolo=(12, .3))
    mallet(buf, 0, 88, .3, .2)
    mallet(buf, .05, 95, .2, .15)


def cute_shatter(buf):
    shards(buf, 0, 10, .3, (3000, 6000), 10109)
    pop(buf, .3, 500, 900, .4)


# Arena épica: weight first. Thick drums, metal, war horns and big magic.
def arena_draw(buf):
    add_texture(buf, 0, .1, (1500, 7000), .8, 11101, lambda t: bell(t, .03, .02))
    add_texture(buf, .07, .03, (2500, 8000), .6, 11102, lambda t: math.exp(-t / .004))
    add_drum(buf, .07, 90, 20, .04, .15)


def arena_play(buf):
    add_drum(buf, 0, 80, 40, .07, .8)
    add_texture(buf, 0, .08, (100, 1800), .8, 11103, lambda t: math.exp(-t / .03))
    add_modes(buf, 0, [(210, .2, .03)])


def arena_land(buf):
    add_drum(buf, 0, 45, 40, .2, 1)
    add_texture(buf, 0, .3, (40, 700), 1.2, 11104, lambda t: math.exp(-t / .12))
    add_modes(buf, .04, [(900, .2, .02), (1400, .1, .012)], attack=.001)
    add_texture(buf, .04, .1, (900, 4000), .3, 11105, lambda t: math.exp(-t / .02))


def arena_cast(buf):
    # Power gathers, then lands.
    add_sweep(buf, 0, .38, (300, 1500), (1200, 7000), .8, 11106, lambda t: (t / .38) ** 2)
    for note in (50, 57, 62):
        add_tone(buf, 0, .4, hz(note), shape='saw', amp=.12, attack=.3, lowpass=1200)
    add_drum(buf, .37, 110, 60, .08, .8)
    add_fm(buf, .37, .5, 330, 1.41, 3, amp=.3, decay=.15, index_decay=.05)


def arena_impact(buf):
    add_explosion(buf, 'creature', speed=1.4, cutoff=3200, decay=.16, amplitude=1.4)
    add_drum(buf, 0, 75, 60, .05, .5)
    add_modes(buf, 0, [(1800, .1, .05)], attack=.001)


def arena_player_hit(buf):
    add_explosion(buf, 'player', speed=.7, cutoff=2000, decay=.5, amplitude=1.4)
    add_drum(buf, 0, 38, 40, .25, .5)
    add_texture(buf, 0, .7, (30, 300), .8, 11107, lambda t: math.exp(-t / .25))


def arena_turn_self(buf):
    # War horn on a fifth over three drum strokes.
    for start, amplitude in [(0, .6), (.12, .7), (.24, 1)]:
        add_drum(buf, start, 70, 35, .12, amplitude)
    for note, amplitude in [(50, .3), (57, .22), (62, .1)]:
        add_tone(buf, .24, .7, hz(note), shape='saw', amp=amplitude, attack=.06, decay=.5, lowpass=900)


def arena_turn_opponent(buf):
    # A low gong: inharmonic bronze with a long decay.
    add_modes(buf, 0, [(110, .5, .6), (167, .35, .5), (231, .25, .4), (298, .15, .3), (411, .08, .2)], attack=.004)
    add_drum(buf, 0, 50, 30, .2, .7)
    add_texture(buf, 0, .1, (100, 2000), .5, 11108, lambda t: math.exp(-t / .03))


def arena_wing(buf):
    add_texture(buf, 0, .55, (90, 900), 1.2, 11109, lambda t: bell(t, .14, .07) + .8 * bell(t, .38, .08))
    add_drum(buf, .1, 60, 10, .06, .2)
    add_drum(buf, .34, 55, 10, .06, .18)


def arena_ability(buf):
    for start in (0, .05):
        add_modes(buf, start, [(2600, .2, .02), (3900, .08, .012)], attack=.001)
    add_sweep(buf, 0, .2, (500, 3000), (1500, 8000), .4, 11110, lambda t: bell(t, .08, .04))
    add_drum(buf, 0, 100, 30, .04, .3)


def arena_resolved(buf):
    add_drum(buf, 0, 90, 20, .05, .5)
    add_texture(buf, 0, .15, (200, 1500), .4, 11111, lambda t: bell(t, .04, .03))


def arena_countered(buf):
    add_tone(buf, 0, .3, 400, 60, shape='saw', amp=.5, decay=.15, lowpass=1200)
    add_texture(buf, .2, .06, (1600, 7000), .8, 11112, lambda t: math.exp(-t / .008))
    add_modes(buf, .2, [(2100, .15, .02), (3300, .07, .012)], attack=.001)


def arena_attack(buf):
    add_sweep(buf, 0, .42, (150, 800), (600, 3500), 1.2, 11113, lambda t: bell(t, .2, .09))
    add_texture(buf, .1, .2, (3000, 8000), .15, 11114, lambda t: bell(t, .1, .06))
    add_drum(buf, .32, 70, 40, .08, .5)


def arena_block(buf):
    add_modes(buf, 0, [(380, .5, .18), (640, .35, .14), (1020, .25, .1), (1530, .12, .07)], attack=.0015)
    add_drum(buf, 0, 100, 40, .05, .4)
    add_texture(buf, 0, .05, (800, 5000), .7, 11115, lambda t: math.exp(-t / .008))


def arena_heal(buf):
    for note in (62, 66, 69):
        add_tone(buf, 0, .65, hz(note), shape='saw', amp=.1, attack=.15, release=.25, lowpass=1600)
    for i, note in enumerate([86, 90, 93]):
        add_fm(buf, .1 + i * .08, .45, hz(note), 3.5, .8, amp=.15, decay=.18)


def arena_poison(buf):
    add_texture(buf, 0, .5, (2500, 8000), .4, 11116, lambda t: bell(t, .12, .1))
    for start, note in [(.05, 90), (.18, 70), (.3, 85)]:
        add_drum(buf, start, note, -25, .08, .7)


def arena_shield(buf):
    for f, amplitude in [(220, .25), (223, .25), (440, .1)]:
        add_tone(buf, 0, .6, f, amp=amplitude, attack=.05, decay=.3, tremolo=(9, .4))
    add_modes(buf, 0, [(1760, .15, .2), (2637, .08, .15)], attack=.004)
    add_sweep(buf, 0, .3, (2000, 6000), (800, 3000), .25, 11117, lambda t: math.exp(-t / .08))


def arena_shatter(buf):
    add_texture(buf, 0, .06, (500, 6000), 1, 11118, lambda t: math.exp(-t / .01))
    shards(buf, .02, 18, .45, (900, 3000), 11119, 1.2)
    add_texture(buf, 0, .6, (40, 500), .6, 11120, lambda t: math.exp(-t / .2))
    add_drum(buf, 0, 60, 40, .1, .5)


# Discreto: small taps and soft tones, low and short. Feedback, not spectacle.
def quiet_draw(buf):
    add_texture(buf, 0, .06, (1500, 6000), 1, 12101, lambda t: math.exp(-t / .012))


def quiet_play(buf):
    add_modes(buf, 0, [(330, .6, .03), (700, .15, .01)])


def quiet_land(buf):
    add_modes(buf, 0, [(180, .7, .05), (410, .15, .02)])


def quiet_cast(buf):
    add_tone(buf, 0, .12, hz(76), amp=.6, decay=.04)
    add_tone(buf, .07, .15, hz(83), amp=.6, decay=.05)


def quiet_impact(buf):
    add_drum(buf, 0, 120, 30, .04, .8)
    add_texture(buf, 0, .05, (100, 1200), .5, 12102, lambda t: math.exp(-t / .015))


def quiet_player_hit(buf):
    add_drum(buf, 0, 80, 30, .07, .8)
    add_drum(buf, .09, 70, 30, .07, .6)


def quiet_turn_self(buf):
    add_tone(buf, 0, .2, hz(81), amp=.5, decay=.08)
    add_tone(buf, .11, .3, hz(88), amp=.5, decay=.12)


def quiet_turn_opponent(buf):
    add_tone(buf, 0, .2, hz(76), amp=.5, decay=.08)
    add_tone(buf, .13, .3, hz(69), amp=.5, decay=.12)


def quiet_wing(buf):
    add_texture(buf, 0, .14, (300, 2000), 1, 12103, lambda t: bell(t, .06, .03))


def quiet_ability(buf):
    for start, seed in [(0, 12104), (.05, 12105)]:
        add_modes(buf, start, [(1500, .3, .008)], attack=.001)
        add_texture(buf, start, .02, (1500, 6000), .3, seed, lambda t: math.exp(-t / .003))


def quiet_resolved(buf):
    add_modes(buf, 0, [(900, .25, .02)])


def quiet_countered(buf):
    add_tone(buf, 0, .08, hz(74), amp=.6, decay=.03)
    add_tone(buf, .07, .1, hz(67), amp=.6, decay=.03)


def quiet_attack(buf):
    add_texture(buf, 0, .22, (300, 3000), 1, 12106, lambda t: bell(t, .1, .05))


def quiet_block(buf):
    add_modes(buf, 0, [(420, .6, .04), (980, .2, .015)])
    add_texture(buf, 0, .02, (800, 5000), .3, 12107, lambda t: math.exp(-t / .004))


def quiet_heal(buf):
    add_tone(buf, 0, .3, hz(72), hz(84), amp=.5, attack=.02, decay=.15)


def quiet_poison(buf):
    add_tone(buf, 0, .15, 300, 180, amp=.6, decay=.05)


def quiet_shield(buf):
    add_tone(buf, 0, .3, hz(93), amp=.35, decay=.1)
    add_tone(buf, 0, .3, hz(100), amp=.15, decay=.08)


def quiet_shatter(buf):
    shards(buf, 0, 4, .12, (2500, 5000), 12108)


# Taverna: a wooden table, real cards, mugs, coins, dice and a lute.
def tavern_draw(buf):
    add_texture(buf, 0, .1, (1500, 7000), 1, 13101, lambda t: bell(t, .05, .03))
    add_texture(buf, .08, .03, (2000, 8000), .9, 13102, lambda t: math.exp(-t / .004))


def tavern_play(buf):
    # A card slapped on the table.
    add_texture(buf, 0, .06, (300, 4000), 1, 13103, lambda t: math.exp(-t / .01))
    add_modes(buf, 0, [(230, .3, .05), (520, .1, .02)])


def tavern_land(buf):
    # A heavy mug set down, the handle clinking.
    wood(buf, 0, 120, 1, 13104)
    add_texture(buf, 0, .1, (60, 800), .8, 13105, lambda t: math.exp(-t / .03))
    glass(buf, .03, 1900, .1)


def tavern_cast(buf):
    # Lute strum on D major.
    for i, note in enumerate([50, 57, 62, 66, 69]):
        add_pluck(buf, i * .018, hz(note), amp=.3, damping=.995, seed=13110 + i, brightness=.7)


def tavern_impact(buf):
    # A fist on the table; the mugs jump.
    add_drum(buf, 0, 90, 30, .06, .6)
    wood(buf, 0, 100, .8, 13106)
    for start, base in [(.03, 1700), (.06, 2100), (.09, 1850)]:
        glass(buf, start, base, .12, .08)


def tavern_player_hit(buf):
    add_drum(buf, 0, 55, 30, .15, 1)
    wood(buf, 0, 80, 1, 13107)
    add_texture(buf, 0, .4, (80, 2500), .9, 13108, lambda t: math.exp(-t / .12))
    rng = random.Random(13109)
    for i in range(6):
        coin(buf, .05 + rng.uniform(0, .35), rng.uniform(2600, 3600), .18, .12)


def tavern_turn_self(buf):
    # A coin tossed onto the table, bouncing to rest.
    for start, amplitude in [(0, .6), (.22, .4), (.34, .25), (.41, .15), (.45, .08)]:
        coin(buf, start, 3200, amplitude, .3)
    add_pluck(buf, 0, hz(74), amp=.15, damping=.996, seed=13111, brightness=.5)


def tavern_turn_opponent(buf):
    add_pluck(buf, 0, hz(57), amp=.45, damping=.996, seed=13112, brightness=.4)
    add_pluck(buf, .25, hz(50), amp=.5, damping=.996, seed=13113, brightness=.4)
    wood(buf, .25, 140, .5, 13114)


def tavern_wing(buf):
    add_texture(buf, 0, .4, (150, 1500), 1, 13115, lambda t: bell(t, .1, .05) + .7 * bell(t, .27, .06))


def tavern_ability(buf):
    # Dice rolling across the boards.
    rng = random.Random(13116)
    at, gap = 0.0, .045
    for i in range(9):
        f = rng.uniform(1800, 2600)
        add_modes(buf, at, [(f, .3, .01), (f * 2.7, .1, .006)], 1 - i / 12, attack=.0008)
        at += gap * rng.uniform(.6, 1.2)
        gap *= .85


def tavern_resolved(buf):
    add_pluck(buf, 0, hz(69), amp=.4, damping=.993, seed=13117, brightness=.5)


def tavern_countered(buf):
    # A strum muted by the palm.
    for i, note in enumerate([50, 57, 62, 65]):
        add_pluck(buf, i * .015, hz(note), amp=.35, damping=.97, seed=13118 + i, brightness=.6)
    wood(buf, .07, 180, .6, 13122)


def tavern_attack(buf):
    # Boots stomping forward.
    for start, seed in [(0, 13123), (.14, 13124)]:
        wood(buf, start, 95, .9, seed)
    add_texture(buf, 0, .3, (300, 2500), .4, 13125, lambda t: bell(t, .15, .07))


def tavern_block(buf):
    wood(buf, 0, 210, 1, 13126)
    wood(buf, .01, 150, .6, 13127)


def tavern_heal(buf):
    # Pouring, then a toast.
    rng = random.Random(13128)
    for i in range(10):
        f = rng.uniform(300, 650)
        add_tone(buf, i * .028, .04, f, f * 1.4, amp=.25, decay=.015)
    glass(buf, .32, 2100, .6, .25)
    glass(buf, .335, 2350, .5, .22)


def tavern_poison(buf):
    # A bubbling cauldron.
    rng = random.Random(13129)
    for i in range(8):
        add_drum(buf, i * .075 + rng.uniform(0, .03), rng.uniform(90, 170), -30, .05, rng.uniform(.4, .8))
    add_texture(buf, 0, .65, (100, 900), .2, 13130, lambda t: bell(t, .3, .2))


def tavern_shield(buf):
    # A spinning coin, wobbling faster as it settles.
    coin(buf, 0, 2900, .5, .2)
    add_tone(buf, 0, .65, 2900, amp=.18, attack=.01, decay=.3, tremolo=(14, .8))
    add_tone(buf, 0, .65, 2900 * 2.76, amp=.06, attack=.01, decay=.2, tremolo=(14, .8))


def tavern_shatter(buf):
    # A glass mug breaking.
    add_texture(buf, 0, .05, (800, 7000), 1, 13131, lambda t: math.exp(-t / .007))
    shards(buf, .02, 14, .4, (2400, 5600), 13132)
    wood(buf, 0, 110, .4, 13133)


# Ficção científica: beeps, lasers, servos and force fields.
def scifi_draw(buf):
    add_noise8(buf, 0, .04, 12000, 4000, amp=.25, decay=.015, seed=14101)
    add_tone(buf, .02, .06, 2200, 3000, amp=.4, decay=.025)


def scifi_play(buf):
    add_tone(buf, 0, .12, 300, 500, shape='saw', amp=.3, lowpass=1500)
    add_texture(buf, .11, .02, (1500, 7000), .4, 14102, lambda t: math.exp(-t / .004))


def scifi_land(buf):
    # A magnetic clamp locking into place.
    add_tone(buf, 0, .35, 90, 55, shape='saw', amp=.6, decay=.12, lowpass=500)
    add_modes(buf, .02, [(620, .3, .08), (1310, .15, .05)], attack=.001)
    add_texture(buf, .02, .02, (1500, 7000), .5, 14103, lambda t: math.exp(-t / .004))


def scifi_cast(buf):
    # Charging up, then release.
    add_tone(buf, 0, .5, 200, 1800, amp=.4, attack=.05, tremolo=(30, .4))
    add_tone(buf, 0, .5, 400, 3600, shape='tri', amp=.12, attack=.05)
    add_tone(buf, .5, .2, 1800, 1200, amp=.35, decay=.08)


def scifi_impact(buf):
    add_tone(buf, 0, .15, 3000, 250, amp=.5, decay=.06)
    add_noise8(buf, 0, .2, 8000, 1500, amp=.4, decay=.06, seed=14104)


def scifi_player_hit(buf):
    add_tone(buf, 0, .5, 800, 40, shape='saw', amp=.5, decay=.2, lowpass=1800)
    add_noise8(buf, 0, .6, 6000, 400, amp=.5, decay=.2, seed=14105)
    add_drum(buf, 0, 50, 30, .15, .5)


def scifi_turn_self(buf):
    add_notes(buf, 0, [81, 86, 93], .09, length=.08, amp=.45, decay=.05)
    add_fm(buf, .18, .35, hz(93), 1.0, .5, amp=.25, decay=.12)


def scifi_turn_opponent(buf):
    add_notes(buf, 0, [74, 69], .18, length=.14, shape='square', amp=.25, lowpass=1500)
    add_tone(buf, 0, .5, 55, shape='saw', amp=.2, attack=.05, decay=.3, lowpass=300)


def scifi_wing(buf):
    add_sweep(buf, 0, .45, (300, 2500), (1200, 8000), 1, 14106, lambda t: bell(t, .2, .1))
    add_tone(buf, 0, .45, 300, 600, amp=.12, attack=.1, release=.15)


def scifi_ability(buf):
    add_notes(buf, 0, [96, 91], .05, length=.04, shape='square', amp=.25, lowpass=4000)


def scifi_resolved(buf):
    add_tone(buf, 0, .1, 600, 900, amp=.45, decay=.04)


def scifi_countered(buf):
    # Error buzz.
    add_tone(buf, 0, .3, 110, shape='saw', amp=.45, tremolo=(25, .6), lowpass=2500)
    add_tone(buf, 0, .3, 116.5, shape='saw', amp=.3, tremolo=(25, .6), lowpass=2500)
    add_tone(buf, .28, .1, 400, 150, amp=.3, decay=.04)


def scifi_attack(buf):
    add_tone(buf, 0, .12, 2600, 400, amp=.5, decay=.05)
    add_tone(buf, .13, .12, 2400, 350, amp=.5, decay=.05)


def scifi_block(buf):
    # Energy deflected: a ring-modulated metal ping.
    add_tone(buf, 0, .35, 1200, amp=.35, decay=.1, tremolo=(170, 1))
    add_modes(buf, 0, [(1850, .2, .08), (2930, .1, .05)], attack=.001)
    add_noise8(buf, 0, .03, 10000, amp=.3, decay=.008, seed=14107)


def scifi_heal(buf):
    for i, note in enumerate([84, 88, 91, 96, 100]):
        for detune in (-.003, .003):
            add_tone(buf, i * .05, .3, hz(note) * (1 + detune), amp=.12, decay=.1)
    add_tone(buf, 0, .45, 600, 2400, amp=.06, attack=.1)


def scifi_poison(buf):
    # Geiger counter over a dirty hum.
    rng = random.Random(14108)
    for i in range(14):
        add_texture(buf, rng.uniform(0, .55), .01, (2000, 9000), rng.uniform(.4, 1), 14110 + i,
                    lambda t: math.exp(-t / .0015))
    add_tone(buf, 0, .6, 60, shape='saw', amp=.2, tremolo=(8, .5), lowpass=300)


def scifi_shield(buf):
    add_tone(buf, 0, .6, 110, 220, shape='saw', amp=.35, attack=.15, decay=.4, lowpass=900)
    add_tone(buf, 0, .6, 880, amp=.12, attack=.2, tremolo=(16, .6))


def scifi_shatter(buf):
    rng = random.Random(14109)
    for i in range(5):
        add_noise8(buf, i * .05, .04, rng.uniform(2000, 12000), amp=.5, decay=.02, seed=14130 + i)
    for i in range(6):
        add_tone(buf, .05 + i * .05, .04, hz(rng.choice([88, 91, 95, 98]) - 2 * i), shape='square', amp=.18,
                 lowpass=5000, decay=.02)


# Moments added later (untap, sneak, blink, bounce, exile, sacrifice, life loss, shuffle, victory, defeat), pack by pack.
def bits_untap(buf):
    add_notes(buf, 0, [76, 79, 84], .05, length=.04, shape='square', duty=.25, amp=.35, release=.006)


def bits_sneak(buf):
    add_noise8(buf, 0, .16, 1500, 4000, amp=.35, seed=8013, attack=.05)
    add_tone(buf, .15, .1, hz(60), hz(48), shape='tri', amp=.7, decay=.05, frame=FRAME)


def bits_blink(buf):
    add_tone(buf, 0, .16, hz(84), hz(96), shape='square', duty=.125, amp=.3, frame=FRAME / 2)
    add_tone(buf, .18, .2, hz(96), hz(84), shape='square', duty=.125, amp=.3, frame=FRAME / 2)
    add_tone(buf, .38, .14, hz(96), shape='square', duty=.25, amp=.25, decay=.06)


def bits_bounce(buf):
    add_tone(buf, 0, .16, hz(60), hz(84), shape='square', duty=.25, amp=.35, frame=FRAME)
    add_notes(buf, .16, [91], .06, shape='square', duty=.125, amp=.3, decay=.03)


def bits_exile(buf):
    add_tone(buf, 0, .45, hz(84), hz(108), shape='square', duty=.125, amp=.28, decay=.2, frame=FRAME)
    add_noise8(buf, 0, .4, 4000, 15000, amp=.12, decay=.15, seed=8014)


def bits_sacrifice(buf):
    add_tone(buf, 0, .4, 140, 45, shape='tri', amp=1, decay=.18, frame=FRAME)
    add_notes(buf, .02, [55, 54], .14, length=.13, shape='square', duty=.25, amp=.22)
    add_noise8(buf, 0, .2, 1500, 500, amp=.25, decay=.07, seed=8015)


def bits_life_loss(buf):
    add_notes(buf, 0, [72, 67], .1, length=.09, shape='square', duty=.5, amp=.32, decay=.06)


def bits_shuffle(buf):
    rng = random.Random(8016)
    at = 0.0
    for i in range(16):
        add_noise8(buf, at, .02, rng.uniform(7000, 12000), amp=.4, decay=.006, seed=8020 + i)
        at += .03 * .95 ** i
    add_noise8(buf, at + .03, .16, 2000, 6000, amp=.35, seed=8017, attack=.04)


def bits_victory(buf):
    add_notes(buf, 0, [72, 76, 79, 84], .1, length=.09, shape='square', amp=.38)
    add_tone(buf, .4, .7, hz(88), shape='square', amp=.38, decay=.5, vibrato=(7, .01))
    add_tone(buf, .4, .7, hz(84), shape='square', duty=.25, amp=.25, decay=.5)
    add_notes(buf, 0, [48, 52, 55, 60], .1, length=.095, shape='tri', amp=.6)
    add_tone(buf, .4, .7, hz(48), shape='tri', amp=.6, decay=.5)


def bits_defeat(buf):
    add_notes(buf, 0, [67, 66, 65], .22, length=.2, shape='square', duty=.5, amp=.34)
    add_tone(buf, .66, .55, hz(64), hz(52), shape='square', duty=.5, amp=.34, decay=.4, frame=FRAME * 2)
    add_notes(buf, 0, [43, 42, 41], .22, length=.21, shape='tri', amp=.6)
    add_tone(buf, .66, .55, hz(40), shape='tri', amp=.6, decay=.4)


def fantasy_untap(buf):
    for i, note in enumerate([74, 79, 83]):
        add_pluck(buf, i * .05, hz(note), amp=.25, damping=.995, seed=9140 + i, brightness=.55)
    add_texture(buf, 0, .18, (900, 4000), .3, 9141, lambda t: bell(t, .06, .04))


def fantasy_sneak(buf):
    add_sweep(buf, 0, .24, (150, 900), (500, 3000), .9, 9142, lambda t: bell(t, .11, .05))
    add_drum(buf, .2, 85, 20, .06, .45)
    add_pluck(buf, .2, hz(50), amp=.25, damping=.993, seed=9143, brightness=.4)


def fantasy_blink(buf):
    add_sweep(buf, 0, .2, (2000, 7000), (800, 3000), .5, 9144, lambda t: bell(t, .08, .05))
    add_fm(buf, .2, .5, hz(91), 3.5, 1.2, amp=.25, decay=.18, index_decay=.06)
    add_fm(buf, .24, .5, hz(98), 3.5, .9, amp=.15, decay=.15, index_decay=.05)


def fantasy_bounce(buf):
    add_sweep(buf, 0, .22, (400, 1500), (1500, 6000), .7, 9145, lambda t: (t / .22) ** 1.5)
    add_pluck(buf, .2, hz(79), amp=.3, damping=.994, seed=9146, brightness=.6)


def fantasy_exile(buf):
    add_sweep(buf, 0, .6, (800, 3000), (3000, 9000), .6, 9147, lambda t: bell(t, .2, .14))
    for i, note in enumerate([86, 93, 98]):
        add_fm(buf, i * .1, .45, hz(note), 3.5, .7, amp=.12 - i * .025, decay=.18)


def fantasy_sacrifice(buf):
    add_drum(buf, 0, 52, 30, .2, .9)
    add_tone(buf, 0, .6, hz(38), shape='saw', amp=.25, attack=.04, decay=.4, lowpass=500)
    add_tone(buf, 0, .6, hz(45), shape='saw', amp=.15, attack=.05, decay=.4, lowpass=450)
    add_texture(buf, .05, .5, (900, 4500), .25, 9148, lambda t: bell(t, .18, .14))


def fantasy_life_loss(buf):
    for i, note in enumerate([76, 72, 69]):
        add_pluck(buf, i * .08, hz(note), amp=.3, damping=.994, seed=9149 + i, brightness=.5)


def fantasy_shuffle(buf):
    rng = random.Random(9150)
    at, gap = 0.0, .03
    for i in range(20):
        add_texture(buf, at, .02, (1200, 6800), .5 + .3 * rng.random(), 9151 + i, lambda t: math.exp(-t / .004))
        at += gap * rng.uniform(.85, 1.1)
        gap *= .94
    add_sweep(buf, at, .2, (600, 3000), (1500, 6000), .6, 9172, lambda t: bell(t, .08, .05))
    add_fm(buf, at + .15, .4, hz(98), 3.5, .8, amp=.1, decay=.12)


def fantasy_victory(buf):
    for start, note, length in [(0, 62, .14), (.15, 66, .14), (.3, 69, .14), (.45, 74, .9)]:
        add_tone(buf, start, length, hz(note), shape='saw', amp=.32, attack=.025, decay=.8, lowpass=1600)
        add_tone(buf, start, length, hz(note - 12), shape='saw', amp=.18, attack=.03, decay=.8, lowpass=800)
    add_tone(buf, .45, .9, hz(66), shape='saw', amp=.16, attack=.04, decay=.8, lowpass=1300)
    add_drum(buf, .45, 75, 25, .2, .6)
    for i, note in enumerate([86, 90, 93, 98]):
        add_fm(buf, .5 + i * .05, .6, hz(note), 3.5, .9, amp=.1, decay=.25)


def fantasy_defeat(buf):
    for start, note, length in [(0, 57, .35), (.38, 53, .35), (.76, 50, .5)]:
        add_tone(buf, start, length, hz(note), shape='saw', amp=.32, attack=.06, decay=.8, lowpass=700)
        add_tone(buf, start, length, hz(note + 3), shape='saw', amp=.16, attack=.08, decay=.8, lowpass=600)
    add_drum(buf, 0, 50, 30, .25, .6)
    add_drum(buf, .76, 40, 30, .35, .9)


def cute_untap(buf):
    for i, note in enumerate([79, 84]):
        pop(buf, i * .07, hz(note) * .7, hz(note), .45, .05)
    mallet(buf, .14, 91, .3, .12)


def cute_sneak(buf):
    for i in range(3):
        add_tone(buf, i * .07, .05, 380, 300, amp=.35, decay=.02)
    pop(buf, .22, 300, 700, .5, .06)


def cute_blink(buf):
    add_tone(buf, 0, .18, 1600, 600, amp=.3, decay=.08, vibrato=(25, .03))
    add_tone(buf, .2, .2, 600, 1800, amp=.32, decay=.1, vibrato=(25, .03))
    mallet(buf, .38, 100, .3, .15)


def cute_bounce(buf):
    add_tone(buf, 0, .3, 220, 160, amp=.45, decay=.12, vibrato=(16, .2))
    pop(buf, .12, 500, 1300, .45, .06)


def cute_exile(buf):
    add_tone(buf, 0, .45, 700, 2400, amp=.3, attack=.02, decay=.2, vibrato=(8, .02))
    rng = random.Random(10110)
    for i in range(5):
        add_tone(buf, .1 + i * .06, .08, hz(rng.choice([100, 103, 105, 108])), amp=.08, decay=.03)


def cute_sacrifice(buf):
    add_tone(buf, 0, .3, 400, 110, amp=.6, decay=.12)
    mallet(buf, 0, 48, .6, .3)
    pop(buf, .25, 900, 400, .3, .06)


def cute_life_loss(buf):
    for i, note in enumerate([79, 74]):
        mallet(buf, i * .1, note, .5, .14)
    add_tone(buf, .05, .2, 900, 700, amp=.1, decay=.08)


def cute_shuffle(buf):
    rng = random.Random(10111)
    at = 0.0
    for i in range(14):
        pop(buf, at, rng.uniform(1100, 1500), rng.uniform(1700, 2300), .25, .025)
        at += .035 * .94 ** i
    add_sweep(buf, at, .18, (500, 2500), (1500, 6000), .4, 10112, lambda t: bell(t, .07, .04))


def cute_victory(buf):
    for i, note in enumerate([72, 76, 79, 84, 88]):
        mallet(buf, i * .08, note, .55, .18)
    for note in (84, 88, 91):
        mallet(buf, .42, note, .45, .6)
    rng = random.Random(10113)
    for i in range(7):
        add_fm(buf, .45 + i * .05, .25, hz(rng.choice([100, 103, 105, 108])), 2.0, .8, amp=.08, decay=.07)


def cute_defeat(buf):
    # The cartoon "wah-wah": slow falling notes on a wobbling horn.
    for start, note, length in [(0, 67, .26), (.28, 66, .26), (.56, 65, .6)]:
        f0 = hz(note)
        add_tone(buf, start, length, f0, f0 * (.94 if length > .5 else 1), shape='saw', amp=.35, attack=.03, decay=.5,
                 vibrato=(6, .02 if length > .5 else .008), lowpass=1500)


def arena_untap(buf):
    for start, seed in [(0, 11121), (.08, 11122)]:
        add_texture(buf, start, .1, (300, 3000), .9, seed, lambda t: bell(t, .035, .02))
        add_drum(buf, start + .03, 95, 20, .04, .3)


def arena_sneak(buf):
    add_sweep(buf, 0, .26, (100, 600), (400, 2400), 1.1, 11123, lambda t: bell(t, .12, .05))
    add_drum(buf, .22, 70, 40, .07, .6)
    add_modes(buf, .22, [(2300, .08, .1)], attack=.002)


def arena_blink(buf):
    add_sweep(buf, 0, .22, (1500, 7000), (500, 2500), .6, 11124, lambda t: bell(t, .09, .05))
    add_sweep(buf, .22, .22, (500, 2500), (1500, 8000), .7, 11125, lambda t: bell(t, .08, .05))
    add_fm(buf, .4, .4, 660, 1.41, 2, amp=.2, decay=.12, index_decay=.04)


def arena_bounce(buf):
    add_sweep(buf, 0, .24, (200, 1200), (1200, 6000), .9, 11126, lambda t: (t / .24) ** 1.6)
    add_texture(buf, .24, .03, (2500, 8000), .6, 11127, lambda t: math.exp(-t / .004))


def arena_exile(buf):
    add_sweep(buf, 0, .7, (300, 1500), (2500, 9000), .8, 11128, lambda t: bell(t, .22, .16))
    for note in (62, 69, 74):
        add_tone(buf, 0, .7, hz(note), shape='saw', amp=.08, attack=.25, release=.3, lowpass=2500)


def arena_sacrifice(buf):
    add_drum(buf, 0, 42, 40, .25, 1)
    add_modes(buf, 0, [(95, .4, .4), (143, .25, .3), (203, .12, .2)], attack=.004)
    add_texture(buf, 0, .7, (30, 400), .7, 11129, lambda t: math.exp(-t / .2))
    add_texture(buf, .1, .5, (1500, 6000), .2, 11130, lambda t: bell(t, .15, .12))


def arena_life_loss(buf):
    add_drum(buf, 0, 60, 30, .12, .6)
    add_tone(buf, 0, .4, hz(50), hz(45), shape='saw', amp=.25, attack=.03, decay=.25, lowpass=700)


def arena_shuffle(buf):
    rng = random.Random(11131)
    at, gap = 0.0, .03
    for i in range(20):
        add_texture(buf, at, .02, (1000, 7000), .6 + .3 * rng.random(), 11140 + i, lambda t: math.exp(-t / .004))
        at += gap * rng.uniform(.85, 1.1)
        gap *= .94
    add_sweep(buf, at, .22, (300, 1800), (1000, 5000), .8, 11132, lambda t: bell(t, .08, .05))
    add_drum(buf, at + .18, 80, 30, .06, .5)


def arena_victory(buf):
    for start, amplitude in [(0, .5), (.14, .6), (.28, .75), (.42, 1)]:
        add_drum(buf, start, 70, 35, .14, amplitude)
    for note, amplitude in [(50, .3), (57, .24), (62, .18), (66, .12)]:
        add_tone(buf, .42, 1.0, hz(note), shape='saw', amp=amplitude, attack=.05, decay=.8, lowpass=1300)
    add_modes(buf, .42, [(1175, .12, .5), (1760, .07, .35)], attack=.004)


def arena_defeat(buf):
    add_modes(buf, 0, [(82, .5, .9), (125, .35, .7), (173, .25, .5), (223, .15, .4), (309, .08, .25)], attack=.004)
    add_drum(buf, 0, 40, 30, .3, .9)
    add_drum(buf, .5, 34, 30, .35, .7)
    add_texture(buf, 0, 1.0, (30, 300), .6, 11133, lambda t: math.exp(-t / .35))


def quiet_untap(buf):
    add_texture(buf, 0, .08, (800, 4000), .7, 12109, lambda t: bell(t, .03, .015))
    add_modes(buf, .04, [(560, .3, .015)])


def quiet_sneak(buf):
    add_texture(buf, 0, .14, (200, 1600), .8, 12110, lambda t: bell(t, .06, .03))
    add_modes(buf, .12, [(260, .5, .03)])


def quiet_blink(buf):
    add_tone(buf, 0, .1, hz(88), amp=.35, decay=.04)
    add_tone(buf, .1, .16, hz(95), amp=.35, decay=.06)


def quiet_bounce(buf):
    add_tone(buf, 0, .14, hz(72), hz(79), amp=.5, decay=.06)


def quiet_exile(buf):
    add_tone(buf, 0, .3, hz(84), hz(96), amp=.35, attack=.02, decay=.1)


def quiet_sacrifice(buf):
    add_drum(buf, 0, 70, 20, .08, .8)
    add_modes(buf, 0, [(150, .3, .08)])


def quiet_life_loss(buf):
    add_tone(buf, 0, .24, hz(69), hz(62), amp=.5, decay=.1)


def quiet_shuffle(buf):
    for i in range(8):
        add_texture(buf, i * .028, .015, (1500, 6000), .7, 12111 + i, lambda t: math.exp(-t / .003))


def quiet_victory(buf):
    for i, note in enumerate([76, 81, 88]):
        add_tone(buf, i * .1, .35, hz(note), amp=.45, decay=.15)


def quiet_defeat(buf):
    for i, note in enumerate([76, 72, 69]):
        add_tone(buf, i * .13, .35, hz(note), amp=.45, decay=.15)


def tavern_untap(buf):
    # Cards straightened against the table.
    for start, seed in [(0, 13134), (.06, 13135)]:
        add_texture(buf, start, .06, (800, 5000), .8, seed, lambda t: bell(t, .025, .012))
    wood(buf, .1, 260, .35, 13136)


def tavern_sneak(buf):
    # Tiptoes across the floorboards.
    for start, seed in [(0, 13137), (.08, 13138), (.16, 13139)]:
        wood(buf, start, 170, .35, seed)
    add_texture(buf, 0, .25, (200, 1500), .35, 13140, lambda t: bell(t, .12, .06))


def tavern_blink(buf):
    # A sleight of hand: a flourish and a little bell from the bar.
    add_texture(buf, 0, .14, (900, 6000), .7, 13141, lambda t: bell(t, .06, .03))
    coin(buf, .16, 3600, .4, .25)
    coin(buf, .2, 4300, .25, .2)


def tavern_bounce(buf):
    add_texture(buf, 0, .14, (900, 6500), 1, 13142, lambda t: (t / .14) ** 1.3 * min(1, (.14 - t) / .01))
    add_texture(buf, .14, .03, (2000, 8000), .9, 13143, lambda t: math.exp(-t / .004))


def tavern_exile(buf):
    # A candle snuffed: a puff of air and a hiss of smoke.
    add_texture(buf, 0, .08, (300, 2500), 1, 13144, lambda t: math.exp(-t / .02))
    add_texture(buf, .04, .4, (2000, 7000), .3, 13145, lambda t: bell(t, .1, .1))
    add_pluck(buf, .02, hz(81), amp=.12, damping=.995, seed=13146, brightness=.5)


def tavern_sacrifice(buf):
    # A log thrown on the fire.
    wood(buf, 0, 90, 1, 13147)
    add_drum(buf, 0, 60, 30, .1, .6)
    rng = random.Random(13148)
    for i in range(7):
        add_texture(buf, .08 + rng.uniform(0, .4), .01, (1500, 6000), rng.uniform(.3, .7), 13150 + i, lambda t: math.exp(-t / .002))
    add_texture(buf, .05, .5, (400, 3000), .15, 13149, lambda t: bell(t, .2, .15))


def tavern_life_loss(buf):
    # Two coins paid out on the counter.
    coin(buf, 0, 3000, .4, .15)
    coin(buf, .12, 2700, .4, .15)


def tavern_shuffle(buf):
    rng = random.Random(13160)
    at, gap = 0.0, .03
    for i in range(22):
        add_texture(buf, at, .018, (1500, 8000), .6 + .3 * rng.random(), 13161 + i, lambda t: math.exp(-t / .0035))
        at += gap * rng.uniform(.8, 1.15)
        gap *= .94
    add_texture(buf, at + .02, .2, (600, 5000), .8, 13190, lambda t: bell(t, .07, .05))
    wood(buf, at + .2, 230, .5, 13191)


def tavern_victory(buf):
    # A lively strum, then a cheer of clinking mugs.
    for strum, start in [(0, 0), (1, .16), (2, .32)]:
        for i, note in enumerate([55, 59, 62, 67, 71] if strum == 1 else [50, 57, 62, 66, 69]):
            add_pluck(buf, start + i * .014, hz(note), amp=.26, damping=.996, seed=13192 + strum * 10 + i, brightness=.7)
    for start, base in [(.5, 2100), (.52, 2350), (.56, 1950)]:
        glass(buf, start, base, .45, .3)


def tavern_defeat(buf):
    # A sad, slow lute descent.
    for i, note in enumerate([62, 60, 58, 57]):
        add_pluck(buf, i * .26, hz(note), amp=.38, damping=.996, seed=13230 + i, brightness=.4)
        add_pluck(buf, i * .26, hz(note - 12), amp=.2, damping=.996, seed=13240 + i, brightness=.35)


def scifi_untap(buf):
    add_tone(buf, 0, .1, 400, 700, shape='saw', amp=.25, lowpass=1800)
    add_tone(buf, .1, .06, 1400, amp=.3, decay=.02)


def scifi_sneak(buf):
    add_tone(buf, 0, .22, 900, 200, amp=.3, attack=.03, tremolo=(40, .5))
    add_noise8(buf, 0, .2, 3000, 800, amp=.15, decay=.08, seed=14111)


def scifi_blink(buf):
    add_tone(buf, 0, .16, 1200, 3600, amp=.3, decay=.08)
    add_tone(buf, .2, .16, 3600, 1200, amp=.3, decay=.08)
    add_tone(buf, .36, .1, 1800, amp=.25, decay=.04)


def scifi_bounce(buf):
    add_tone(buf, 0, .18, 300, 1500, amp=.35, decay=.08)
    add_noise8(buf, .16, .03, 9000, amp=.25, decay=.008, seed=14112)


def scifi_exile(buf):
    # Teleported away.
    add_tone(buf, 0, .55, 400, 4000, amp=.3, attack=.03, tremolo=(45, .7))
    add_tone(buf, 0, .55, 600, 6000, shape='tri', amp=.08, attack=.05)


def scifi_sacrifice(buf):
    add_tone(buf, 0, .5, 300, 30, shape='saw', amp=.45, decay=.2, lowpass=900)
    add_drum(buf, 0, 45, 30, .15, .6)
    add_noise8(buf, .05, .3, 2000, 500, amp=.18, decay=.12, seed=14113)


def scifi_life_loss(buf):
    add_notes(buf, 0, [79, 74], .1, length=.08, amp=.4, decay=.05)


def scifi_shuffle(buf):
    rng = random.Random(14114)
    at = 0.0
    for i in range(16):
        add_tone(buf, at, .02, rng.uniform(1800, 3200), amp=.2, decay=.008)
        at += .03 * .95 ** i
    add_tone(buf, at + .03, .14, 500, 1200, shape='saw', amp=.2, lowpass=2500)


def scifi_victory(buf):
    add_notes(buf, 0, [76, 81, 85, 88], .1, length=.09, amp=.4, decay=.08)
    for note in (88, 93, 97):
        for detune in (-.003, .003):
            add_tone(buf, .4, .8, hz(note) * (1 + detune), amp=.1, attack=.02, decay=.5)
    add_tone(buf, .4, .8, 55, 110, shape='saw', amp=.2, attack=.05, decay=.5, lowpass=600)


def scifi_defeat(buf):
    # Power down.
    add_tone(buf, 0, 1.0, 600, 40, shape='saw', amp=.35, decay=.6, lowpass=1500)
    add_notes(buf, 0, [74, 70, 67], .22, length=.18, shape='square', amp=.15, lowpass=1500)
    add_noise8(buf, .9, .1, 6000, amp=.15, decay=.03, seed=14115)


# Counters: added to a permanent or a player. The good one rises; the bad one (-1/-1, poison) is darker and falls.
def bits_counter(buf):
    add_notes(buf, 0, [84, 91], .05, length=.04, shape='square', duty=.25, amp=.32, release=.006)


def bits_counter_bad(buf):
    add_notes(buf, 0, [62, 55], .06, length=.05, shape='square', duty=.5, amp=.3, release=.006)
    add_tone(buf, .06, .08, hz(43), shape='tri', amp=.5, decay=.04)


def fantasy_counter(buf):
    for i, note in enumerate([86, 93]):
        add_modes(buf, i * .07, [(hz(note), .3, .22), (hz(note) * 2.01, .08, .1)], attack=.003)
    add_texture(buf, .05, .2, (4000, 9000), .06, 9301, lambda t: bell(t, .05, .04))


def fantasy_counter_bad(buf):
    for i, note in enumerate([63, 62]):
        add_modes(buf, i * .09, [(hz(note), .35, .2), (hz(note) * 2.4, .08, .08)], attack=.004)
    add_tone(buf, 0, .3, hz(38), amp=.18, attack=.03, decay=.15)


def cute_counter(buf):
    pop(buf, 0, 500, 1100, .5)
    mallet(buf, .06, 88, .55, decay=.12)


def cute_counter_bad(buf):
    pop(buf, 0, 700, 300, .5)
    mallet(buf, .07, 64, .6, decay=.12)


def arena_counter(buf):
    coin(buf, 0, 1320, .6, decay=.1)
    coin(buf, .07, 1760, .7, decay=.14)
    add_drum(buf, 0, 85, 25, .05, .35)


def arena_counter_bad(buf):
    coin(buf, 0, 520, .5, decay=.08)
    add_drum(buf, .06, 55, 30, .12, .8)
    add_texture(buf, .06, .12, (80, 900), .35, 9302, lambda t: math.exp(-t / .03))


def quiet_counter(buf):
    add_texture(buf, 0, .03, (1500, 6000), .5, 12201, lambda t: math.exp(-t / .004))
    add_tone(buf, .02, .1, hz(84), hz(88), amp=.35, decay=.04)


def quiet_counter_bad(buf):
    add_texture(buf, 0, .03, (400, 2500), .5, 12202, lambda t: math.exp(-t / .006))
    add_tone(buf, .02, .12, hz(64), hz(60), amp=.4, decay=.05)


def tavern_counter(buf):
    coin(buf, 0, 2100, .55, decay=.09)
    wood(buf, 0, 520, .4, seed=13201)
    coin(buf, .08, 2640, .45, decay=.12)


def tavern_counter_bad(buf):
    # A bone die dropped on the boards: two dull knocks.
    wood(buf, 0, 300, .8, seed=13202)
    wood(buf, .07, 240, .6, seed=13203)


def scifi_counter(buf):
    add_notes(buf, 0, [88, 95], .05, length=.04, amp=.35, decay=.03)
    add_noise8(buf, 0, .02, 9000, amp=.12, decay=.005, seed=14201)


def scifi_counter_bad(buf):
    add_tone(buf, 0, .07, 520, 440, shape='saw', amp=.25, lowpass=1600, decay=.04)
    add_tone(buf, .08, .1, 330, 260, shape='saw', amp=.28, lowpass=1300, decay=.05)



# Planeswalkers: one arrives (a rising swell landing on a bright chord) and one uses loyalty (a struck seal and a glint).
# The loyalty seal is also played slower and louder for an ultimate, so it keeps a clean, open tail.
def bits_walker(buf):
    add_tone(buf, 0, .3, hz(60), hz(84), shape='square', duty=.125, amp=.22, attack=.02, frame=FRAME)
    add_notes(buf, .08, [72, 76, 79], .07, length=.06, shape='square', duty=.25, amp=.3)
    for note, duty, amplitude in [(84, .25, .3), (88, .125, .22)]:
        add_tone(buf, .3, .55, hz(note), shape='square', duty=duty, amp=amplitude, decay=.25, vibrato=(6, .008))
    add_tone(buf, .3, .55, hz(60), shape='tri', amp=.55, decay=.3)
    add_noise8(buf, .3, .05, 10000, amp=.15, decay=.012, seed=8301)


def bits_loyalty(buf):
    add_tone(buf, 0, .12, hz(79), shape='square', duty=.5, amp=.3, decay=.05)
    add_tone(buf, 0, .14, hz(55), hz(43), shape='tri', amp=.6, decay=.06, frame=FRAME)
    add_noise8(buf, 0, .03, 12000, amp=.2, decay=.008, seed=8302)
    add_notes(buf, .09, [91, 95, 98, 103], .04, length=.035, shape='square', duty=.125, amp=.2, release=.006)


def fantasy_walker(buf):
    add_sweep(buf, 0, .4, (800, 3000), (3000, 9000), .45, 9401, lambda t: (t / .38) ** 1.6 * bell(t, .36, .14))
    for i, note in enumerate([69, 74, 78, 81, 86]):
        add_pluck(buf, .04 + i * .06, hz(note), amp=.22, damping=.996, seed=9402 + i, brightness=.55)
    add_tone(buf, 0, .9, hz(38), amp=.16, attack=.25, decay=.5)
    for note, amplitude in [(62, .2), (69, .16), (74, .12)]:
        add_tone(buf, .34, .55, hz(note), shape='saw', amp=amplitude, attack=.03, decay=.4, lowpass=1500)
    add_fm(buf, .34, .55, hz(90), 3.5, 1.2, amp=.2, decay=.22, index_decay=.08)
    add_drum(buf, .34, 75, 25, .12, .35)


def fantasy_loyalty(buf):
    add_fm(buf, 0, .6, hz(79), 2.76, 2.2, amp=.35, decay=.22, index_decay=.04)
    add_modes(buf, 0, [(hz(55), .25, .2)], attack=.002)
    add_texture(buf, 0, .03, (2000, 8000), .4, 9411, lambda t: math.exp(-t / .005))
    for i, note in enumerate([91, 95, 98, 103]):
        add_fm(buf, .07 + i * .04, .3, hz(note), 3.5, .7, amp=.1, decay=.09)


def cute_walker(buf):
    add_tone(buf, 0, .3, 400, 1400, amp=.2, attack=.1, vibrato=(9, .02))
    for i, note in enumerate([79, 84, 88]):
        mallet(buf, .06 + i * .08, note, .4, .15)
    for note, amplitude in [(91, .45), (96, .3), (67, .4)]:
        mallet(buf, .3, note, amplitude, .35)
    add_fm(buf, .3, .5, hz(103), 2.0, .8, amp=.1, decay=.2)
    rng = random.Random(10301)
    for i in range(4):
        add_tone(buf, .38 + i * .06, .08, hz(rng.choice([103, 105, 108])), amp=.07, decay=.03)


def cute_loyalty(buf):
    mallet(buf, 0, 79, .6, .22)
    add_fm(buf, 0, .4, hz(91), 3.0, 1.2, amp=.25, decay=.12, index_decay=.04)
    pop(buf, .08, 800, 1800, .35)
    pop(buf, .14, 1100, 2400, .25)


def arena_walker(buf):
    add_sweep(buf, 0, .4, (300, 1500), (1500, 7500), .7, 11301, lambda t: (t / .4) ** 2)
    add_tone(buf, 0, .9, 55, shape='saw', amp=.12, attack=.3, decay=.5, lowpass=400)
    add_drum(buf, .38, 60, 40, .16, .9)
    for note, amplitude in [(50, .26), (57, .2), (62, .14), (66, .08)]:
        add_tone(buf, .38, .5, hz(note), shape='saw', amp=amplitude, attack=.03, decay=.45, lowpass=1300)
    add_modes(buf, .38, [(1760, .1, .3), (2637, .06, .2), (3520, .03, .12)], attack=.004)


def arena_loyalty(buf):
    add_drum(buf, 0, 95, 40, .06, .7)
    add_modes(buf, 0, [(660, .35, .3), (660 * 2.76, .18, .16), (660 * 5.4, .08, .07)], attack=.001)
    add_texture(buf, 0, .04, (900, 6000), .6, 11311, lambda t: math.exp(-t / .007))
    add_sweep(buf, .05, .3, (1500, 5000), (4000, 9000), .3, 11312, lambda t: bell(t, .1, .06))


def quiet_walker(buf):
    add_tone(buf, 0, .3, hz(69), hz(81), amp=.2, attack=.15, release=.05)
    add_tone(buf, .26, .35, hz(81), amp=.4, decay=.14)
    add_tone(buf, .26, .35, hz(88), amp=.25, decay=.12)


def quiet_loyalty(buf):
    add_modes(buf, 0, [(1175, .45, .06), (1175 * 2.76, .1, .02)], attack=.001)
    add_tone(buf, .05, .12, hz(91), hz(96), amp=.25, decay=.04)


def tavern_walker(buf):
    # A slow rolled lute chord rising, then a struck bell over the bar.
    for i, note in enumerate([50, 57, 62, 66, 69, 74]):
        add_pluck(buf, i * .055, hz(note), amp=.28, damping=.997, seed=13301 + i, brightness=.6)
    for note, amplitude in [(62, .3), (74, .22), (78, .14)]:
        add_pluck(buf, .36, hz(note), amp=amplitude, damping=.997, seed=13310 + note, brightness=.75)
    glass(buf, .36, 1760, .45, .35)
    wood(buf, .36, 140, .4, 13320)


def tavern_loyalty(buf):
    # A wax seal pressed onto a letter, then a coin ringing.
    wood(buf, 0, 260, .8, 13321)
    coin(buf, .01, 1568, .55, .25)
    for start, base, amplitude in [(.08, 2637, .2), (.13, 3136, .16)]:
        glass(buf, start, base, amplitude, .12)


def scifi_walker(buf):
    add_tone(buf, 0, .38, 150, 1200, amp=.3, attack=.05, tremolo=(24, .4))
    add_tone(buf, 0, .38, 75, 150, shape='saw', amp=.2, attack=.2, lowpass=500)
    for note, amplitude in [(81, .2), (88, .16), (93, .12)]:
        for detune in (-.003, .003):
            add_tone(buf, .36, .55, hz(note) * (1 + detune), amp=amplitude, decay=.25)
    add_noise8(buf, .36, .04, 11000, amp=.15, decay=.01, seed=14301)


def scifi_loyalty(buf):
    add_tone(buf, 0, .3, 1400, amp=.3, decay=.08, tremolo=(140, 1))
    add_modes(buf, 0, [(980, .25, .12), (1960 * 1.03, .1, .06)], attack=.001)
    add_tone(buf, 0, .08, 120, 60, shape='saw', amp=.25, decay=.04, lowpass=600)
    add_notes(buf, .07, [93, 98, 105], .035, length=.03, amp=.2, decay=.02)


# Pack folder -> (early reflections, [(file, material, duration, first-pass peak, room, composer)]).
# Files match the classic set (generate.DESIGNS); a missing cue would fall silent in that pack.
# Reminder (two equal taps, never the turn's call), alarm (repeated, insistent), graveyard (a card falling to the pile),
# equip (metal fitted and fastened) and dice (tumbling knocks that slow down): one of each per pack.
def bits_reminder(buf):
    add_notes(buf, 0, [88, None, None, 88], .05, length=.06, shape='square', duty=.25, amp=.32, release=.008)


def bits_alarm(buf):
    add_notes(buf, 0, [93, 86, 93, 86, 93, 86], .1, length=.09, shape='square', duty=.5, amp=.3, release=.006)
    add_notes(buf, 0, [57, None, 57, None, 57, None], .1, length=.09, shape='tri', amp=.45)


def bits_graveyard(buf):
    add_tone(buf, 0, .2, hz(76), hz(52), shape='square', duty=.125, amp=.3, frame=FRAME)
    add_tone(buf, .18, .12, 110, 50, shape='tri', amp=.7, decay=.05, frame=FRAME)
    add_noise8(buf, .18, .05, 2000, amp=.25, decay=.015, seed=8101)


def bits_equip(buf):
    add_noise8(buf, 0, .05, 12000, amp=.45, decay=.012, seed=8102)
    add_tone(buf, 0, .14, hz(79), shape='square', duty=.25, amp=.25, decay=.05)
    add_tone(buf, 0, .14, hz(80), shape='square', duty=.125, amp=.2, decay=.05)
    add_tone(buf, .13, .05, hz(96), shape='square', duty=.125, amp=.25, decay=.02)


def bits_dice(buf):
    rng = random.Random(8103)
    at, gap = 0.0, .04
    for i in range(7):
        add_noise8(buf, at, .03, rng.uniform(5000, 9000), amp=.45 * (1 - i / 10), decay=.008, seed=8104 + i)
        add_tone(buf, at, .03, hz(rng.choice([72, 74, 76, 79])), shape='square', duty=.125, amp=.15 * (1 - i / 10), decay=.01)
        at += gap * rng.uniform(.8, 1.2)
        gap *= 1.18


def fantasy_reminder(buf):
    for start in (0, .19):
        glass(buf, start, hz(88), .7, decay=.2)
    add_texture(buf, 0, .4, (4000, 9000), .05, 9401, lambda t: bell(t, .1, .08))


def fantasy_alarm(buf):
    # A tower bell rung three times over a low drum.
    for start, amplitude in [(0, .85), (.27, .9), (.54, 1)]:
        add_fm(buf, start, .5, hz(69), 1.4, 2.2, amp=.4 * amplitude, decay=.3, index_decay=.12)
        add_drum(buf, start, 60, 25, .1, .4 * amplitude)


def fantasy_graveyard(buf):
    add_texture(buf, 0, .18, (700, 4500), .9, 9402, lambda t: bell(t, .06, .035))
    add_pluck(buf, .15, hz(45), amp=.4, damping=.993, seed=9403, brightness=.35)
    add_drum(buf, .15, 70, 20, .07, .35)


def fantasy_equip(buf):
    # Steel slid home: a ringing blade and the latch of a scabbard.
    add_sweep(buf, 0, .12, (1500, 5000), (3000, 9000), .4, 9404, lambda t: bell(t, .06, .03))
    add_fm(buf, .1, .45, 1180, 1.41, 1.8, amp=.3, decay=.12, index_decay=.04)
    add_modes(buf, .1, [(160, .25, .04)], attack=.002)
    add_texture(buf, .24, .02, (2000, 8000), .4, 9405, lambda t: math.exp(-t / .003))


def fantasy_dice(buf):
    rng = random.Random(9406)
    at, gap = 0.0, .04
    for i in range(7):
        wood(buf, at, rng.uniform(700, 1000), .7 * (1 - i / 10), seed=9407 + i)
        at += gap * rng.uniform(.8, 1.2)
        gap *= 1.17
    glass(buf, at, hz(93), .25, decay=.15)


def cute_reminder(buf):
    for start in (0, .17):
        pop(buf, start, 700, 1000, .35, .04)
        mallet(buf, start + .02, 84, .5, decay=.14)


def cute_alarm(buf):
    # A little alarm clock ringing.
    for i in range(12):
        mallet(buf, i * .055, 96 if i % 2 else 91, .45, decay=.05)
    mallet(buf, .7, 84, .5, decay=.2)


def cute_graveyard(buf):
    pop(buf, 0, 900, 220, .6, .18)
    mallet(buf, .17, 48, .6, decay=.12)


def cute_equip(buf):
    pop(buf, 0, 400, 800, .4, .04)
    coin(buf, .02, 1900, .45, decay=.08)
    mallet(buf, .12, 91, .4, decay=.08)


def cute_dice(buf):
    rng = random.Random(10201)
    at, gap = 0.0, .045
    for i in range(7):
        pop(buf, at, rng.uniform(500, 900), rng.uniform(300, 500), .45 * (1 - i / 10), .03)
        at += gap * rng.uniform(.8, 1.2)
        gap *= 1.15
    mallet(buf, at, 88, .35, decay=.1)


def arena_reminder(buf):
    for start in (0, .2):
        coin(buf, start, 1180, .5, decay=.16)
        add_drum(buf, start, 110, 20, .04, .2)


def arena_alarm(buf):
    # Three war-horn blasts over drum strokes.
    for start in (0, .3, .6):
        add_drum(buf, start, 65, 35, .12, .8)
        for note, amplitude in [(57, .3), (64, .2)]:
            add_tone(buf, start, .26, hz(note), shape='saw', amp=amplitude, attack=.02, release=.06, lowpass=1100)


def arena_graveyard(buf):
    add_texture(buf, 0, .15, (500, 3500), .7, 11201, lambda t: bell(t, .05, .03))
    add_drum(buf, .13, 48, 30, .16, .9)
    add_texture(buf, .13, .2, (60, 900), .6, 11202, lambda t: math.exp(-t / .05))


def arena_equip(buf):
    # Anvil strike and a heavy strap pulled tight.
    add_fm(buf, 0, .4, 820, 2.76, 2.5, amp=.4, decay=.1, index_decay=.03)
    add_drum(buf, 0, 90, 30, .05, .5)
    add_texture(buf, 0, .05, (900, 6000), .5, 11203, lambda t: math.exp(-t / .006))
    add_texture(buf, .16, .1, (300, 2500), .4, 11204, lambda t: bell(t, .04, .02))


def arena_dice(buf):
    rng = random.Random(11205)
    at, gap = 0.0, .04
    for i in range(7):
        wood(buf, at, rng.uniform(380, 560), .8 * (1 - i / 10), seed=11206 + i)
        at += gap * rng.uniform(.8, 1.25)
        gap *= 1.17
    add_drum(buf, at, 80, 15, .04, .25)


def quiet_reminder(buf):
    add_tone(buf, 0, .12, hz(84), amp=.4, decay=.05)
    add_tone(buf, .16, .12, hz(84), amp=.4, decay=.05)


def quiet_alarm(buf):
    for start in (0, .2, .4):
        add_tone(buf, start, .16, hz(88), amp=.45, decay=.07)
        add_tone(buf, start, .16, hz(76), amp=.2, decay=.07)


def quiet_graveyard(buf):
    add_texture(buf, 0, .12, (500, 3000), .6, 12301, lambda t: bell(t, .04, .025))
    add_tone(buf, .08, .14, hz(60), hz(55), amp=.4, decay=.05)


def quiet_equip(buf):
    add_modes(buf, 0, [(1900, .25, .03), (2900, .1, .02)], attack=.001)
    add_texture(buf, .08, .02, (2000, 7000), .3, 12302, lambda t: math.exp(-t / .003))


def quiet_dice(buf):
    rng = random.Random(12303)
    at, gap = 0.0, .045
    for i in range(5):
        add_modes(buf, at, [(rng.uniform(900, 1300), .25 * (1 - i / 8), .012)], attack=.001)
        at += gap * rng.uniform(.8, 1.2)
        gap *= 1.2


def tavern_reminder(buf):
    add_pluck(buf, 0, hz(76), amp=.45, damping=.995, seed=13301, brightness=.6)
    add_pluck(buf, .17, hz(76), amp=.45, damping=.995, seed=13302, brightness=.6)


def tavern_alarm(buf):
    # The innkeeper's handbell, shaken.
    for i, start in enumerate((0, .14, .28, .42, .56)):
        coin(buf, start, 1450, .55 if i % 2 else .7, decay=.22)


def tavern_graveyard(buf):
    add_texture(buf, 0, .16, (700, 4500), .9, 13303, lambda t: bell(t, .06, .035))
    wood(buf, .14, 170, .7, seed=13304)


def tavern_equip(buf):
    # Leather strap and an iron buckle.
    add_texture(buf, 0, .12, (300, 2500), .6, 13305, lambda t: bell(t, .05, .025))
    coin(buf, .1, 2400, .4, decay=.06)
    wood(buf, .1, 400, .35, seed=13306)
    coin(buf, .19, 3100, .3, decay=.04)


def tavern_dice(buf):
    # Shaken in a leather cup, then thrown on the boards (the ability is the roll on its own).
    rng = random.Random(13307)
    for i in range(6):
        add_texture(buf, i * .03, .02, (400, 2500), .4, 13308 + i, lambda t: math.exp(-t / .005))
    at, gap = .22, .04
    for i in range(6):
        wood(buf, at, rng.uniform(600, 850), .7 * (1 - i / 9), seed=13320 + i)
        at += gap * rng.uniform(.8, 1.2)
        gap *= 1.18


def scifi_reminder(buf):
    add_fm(buf, 0, .14, hz(88), 2.0, .6, amp=.35, decay=.05)
    add_fm(buf, .17, .14, hz(88), 2.0, .6, amp=.35, decay=.05)


def scifi_alarm(buf):
    # A klaxon sweeping three times.
    for start in (0, .3, .6):
        add_tone(buf, start, .26, 520, 880, shape='square', amp=.25, attack=.01, release=.03, lowpass=2200)
        add_tone(buf, start, .26, 260, 440, shape='saw', amp=.15, attack=.01, release=.03, lowpass=900)


def scifi_graveyard(buf):
    # Deleted: a falling chirp into a low thud.
    add_tone(buf, 0, .18, 1400, 180, amp=.35, decay=.1)
    add_tone(buf, .16, .1, 90, 50, amp=.5, decay=.04)
    add_noise8(buf, .16, .04, 3000, amp=.15, decay=.01, seed=14301)


def scifi_equip(buf):
    # A magnetic lock engaging.
    add_tone(buf, 0, .16, 120, 480, shape='saw', amp=.25, attack=.01, lowpass=1500)
    add_noise8(buf, .15, .03, 11000, amp=.35, decay=.006, seed=14302)
    add_fm(buf, .15, .2, 1600, 1.5, 1.2, amp=.2, decay=.05)


def scifi_dice(buf):
    # A random-number generator settling on a result.
    rng = random.Random(14303)
    at, gap = 0.0, .035
    for i in range(8):
        add_tone(buf, at, .03, hz(rng.choice([84, 86, 88, 91, 93, 96])), amp=.3, decay=.012)
        at += gap
        gap *= 1.17
    add_tone(buf, at, .12, hz(91), amp=.35, decay=.06)


# blocked (something stopped by a permanent): a short rise cut flat by a dull stop, one per pack.
def bits_blocked(buf):
    add_tone(buf, 0, .1, hz(64), hz(76), shape='square', duty=.25, amp=.3, frame=FRAME)
    add_tone(buf, .1, .12, 90, 45, shape='tri', amp=.75, decay=.04, frame=FRAME)
    add_noise8(buf, .1, .04, 1800, amp=.3, decay=.01, seed=8121)
    add_tone(buf, .12, .1, hz(52), shape='square', duty=.125, amp=.18, decay=.05)


def fantasy_blocked(buf):
    add_sweep(buf, 0, .14, (1500, 4000), (2500, 7000), .45, 9161, lambda t: (t / .14) ** 1.5)
    add_drum(buf, .13, 80, 35, .09, .8)
    add_fm(buf, .13, .35, hz(50), 1.414, 1.4, amp=.25, decay=.1, index_decay=.04)


def cute_blocked(buf):
    pop(buf, 0, 500, 1300, .35, .07)
    wood(buf, .08, 260, .8, 10161)
    add_tone(buf, .1, .18, 420, 300, amp=.2, decay=.08, vibrato=(9, .02))


def arena_blocked(buf):
    add_tone(buf, 0, .12, 120, 260, shape='saw', amp=.35, lowpass=900)
    add_drum(buf, .11, 70, 30, .1, 1)
    add_modes(buf, .11, [(310, .2, .08), (329, .15, .07)], attack=.002)
    add_texture(buf, .11, .05, (200, 1500), .6, 11161, lambda t: math.exp(-t / .01))


def quiet_blocked(buf):
    add_tone(buf, 0, .06, hz(67), hz(71), amp=.4, decay=.03)
    add_tone(buf, .06, .1, hz(55), amp=.55, decay=.03, lowpass=900)


def tavern_blocked(buf):
    # A knock on a barred door, the latch not giving.
    wood(buf, 0, 150, .9, 13161)
    add_modes(buf, 0, [(196, .2, .07), (311, .08, .04)], attack=.002)
    add_texture(buf, .02, .04, (900, 4000), .3, 13162, lambda t: math.exp(-t / .006))


def scifi_blocked(buf):
    # Access denied: two flat low beeps.
    for start in (0, .13):
        add_tone(buf, start, .1, 196, shape='square', duty=.5, amp=.3, lowpass=1800)
        add_tone(buf, start, .1, 207.6, shape='square', duty=.5, amp=.2, lowpass=1800)



# stack (an item lands on top of others; the game raises its pitch per item) and stack-clear (the pile empties after 3+).
def bits_stack(buf):
    add_noise8(buf, 0, .03, 3200, amp=.35, decay=.01, seed=8131)
    add_tone(buf, 0, .07, 120, 60, shape='tri', amp=.7, decay=.03, frame=FRAME)
    add_tone(buf, .045, .06, hz(79), shape='square', duty=.25, amp=.16, decay=.03)


def bits_stack_clear(buf):
    add_notes(buf, 0, [72, 76, 79, 84], .055, length=.09, shape='square', duty=.25, amp=.22, decay=.06)
    add_tone(buf, .22, .2, hz(84), shape='tri', amp=.25, decay=.08)


def fantasy_stack(buf):
    add_texture(buf, 0, .05, (800, 5000), .7, 9171, lambda t: math.exp(-t / .009))
    add_drum(buf, .005, 120, 45, .06, .6)
    add_fm(buf, .04, .22, hz(88), 2.0, .5, amp=.12, decay=.08)


def fantasy_stack_clear(buf):
    add_sweep(buf, 0, .3, (2000, 6000), (600, 2500), .3, 9172, lambda t: bell(t, .08, .06))
    for i, note in enumerate((72, 76, 79, 84)):
        add_fm(buf, .05 + i * .05, .5, hz(note), 2.0, .8, amp=.13, decay=.22, index_decay=.1)


def cute_stack(buf):
    pop(buf, 0, 300, 650, .55, .05)
    wood(buf, .01, 330, .5, 10171)
    mallet(buf, .05, 91, .18, .08)


def cute_stack_clear(buf):
    for i, note in enumerate((72, 76, 79, 84)):
        mallet(buf, i * .05, note, .32, .2)
    pop(buf, .2, 700, 1400, .25, .06)


def arena_stack(buf):
    add_texture(buf, 0, .05, (300, 3000), .9, 11171, lambda t: math.exp(-t / .01))
    add_drum(buf, 0, 90, 38, .08, .9)
    add_modes(buf, .01, [(220, .15, .06), (330, .08, .05)], attack=.002)


def arena_stack_clear(buf):
    add_sweep(buf, 0, .3, (400, 2500), (150, 900), .35, 11172, lambda t: bell(t, .07, .07))
    for i, note in enumerate((60, 64, 67, 72)):
        add_tone(buf, .05 + i * .04, .45 - i * .04, hz(note), shape='saw', amp=.14, decay=.2, lowpass=1800)


def quiet_stack(buf):
    add_tone(buf, 0, .06, hz(64), amp=.35, decay=.025, lowpass=1200)
    add_texture(buf, 0, .03, (800, 3000), .25, 12171, lambda t: math.exp(-t / .006))


def quiet_stack_clear(buf):
    for i, note in enumerate((72, 76, 79)):
        add_tone(buf, i * .06, .22, hz(note), amp=.22, decay=.09)


def tavern_stack(buf):
    # A card slapped down on the table, the mug rattling.
    add_texture(buf, 0, .04, (700, 4500), .9, 13171, lambda t: math.exp(-t / .007))
    wood(buf, .005, 180, .7, 13172)


def tavern_stack_clear(buf):
    for i, note in enumerate((67, 71, 74, 79)):
        add_pluck(buf, i * .045, hz(note), amp=.28, damping=.995, seed=13173 + i, brightness=.7)


def scifi_stack(buf):
    # A data block locking onto a queue.
    add_tone(buf, 0, .05, 300, 900, shape='square', duty=.5, amp=.16, lowpass=2400)
    add_tone(buf, .045, .07, 140, shape='sine', amp=.5, decay=.03)
    add_noise8(buf, 0, .03, 6000, amp=.15, decay=.01, seed=14171)


def scifi_stack_clear(buf):
    add_tone(buf, 0, .25, 400, 1200, shape='sine', amp=.15, decay=.15)
    for i, note in enumerate((76, 81, 88)):
        add_tone(buf, .08 + i * .05, .18, hz(note), shape='square', duty=.5, amp=.1, lowpass=3000, decay=.08)


PACKS = {
    '8bits': (((.023, 1), (.047, .5)), [
        ('01-card-draw', 'pulse / two-note blip', .14, .26, 0, bits_draw),
        ('02-card-play', 'pulse and noise / short drop', .14, .26, 0, bits_play),
        ('03-land', 'triangle bass / falling thump', .32, .40, .02, bits_land),
        ('04-cast', 'pulse arpeggio / held note', .62, .36, .05, bits_cast),
        ('05-impact', 'noise channel / short burst', .34, .44, .02, bits_impact),
        ('06-turn', 'pulse and triangle / rising fanfare', .76, .42, .06, bits_turn_self),
        ('07-wing', 'pulse sweeps / two flaps', .32, .24, 0, bits_wing),
        ('08-player-hit', 'noise and triangle / long blast', .74, .48, .04, bits_player_hit),
        ('09-opponent-turn', 'pulse and triangle / falling call', .80, .42, .06, bits_turn_opponent),
        ('10-ability', 'pulse / select blips', .18, .28, 0, bits_ability),
        ('11-resolved', 'triangle / two soft notes', .16, .18, 0, bits_resolved),
        ('12-countered', 'pulse / stepped fall', .40, .34, .02, bits_countered),
        ('13-attack', 'noise and pulse / rising rush', .36, .34, .02, bits_attack),
        ('14-block', 'detuned pulses / clang', .28, .36, .03, bits_block),
        ('15-heal', 'pulse arpeggio / sparkle', .58, .30, .04, bits_heal),
        ('16-poison', 'wobbling pulses / three drops', .44, .32, .02, bits_poison),
        ('17-shield', 'tremolo pulses / shimmer', .52, .30, .04, bits_shield),
        ('18-shatter', 'noise and blips / falling bits', .48, .38, .02, bits_shatter),
        ('19-untap', 'pulse / three quick blips', 0.24, 0.24, 0, bits_untap),
        ('20-sneak', 'noise rush / triangle thud', 0.3, 0.3, 0.02, bits_sneak),
        ('21-blink', 'pulse sweeps / out and back', 0.56, 0.28, 0.04, bits_blink),
        ('22-bounce', 'rising pulse / blip', 0.26, 0.28, 0.01, bits_bounce),
        ('23-exile', 'pulse climb and hiss / fading', 0.5, 0.26, 0.04, bits_exile),
        ('24-sacrifice', 'triangle drop / low call', 0.46, 0.4, 0.03, bits_sacrifice),
        ('25-life-loss', 'pulse / two falling notes', 0.24, 0.26, 0.01, bits_life_loss),
        ('26-shuffle', 'noise ticks / sweep', 0.72, 0.28, 0.02, bits_shuffle),
        ('27-victory', 'pulse and triangle / victory jingle', 1.16, 0.42, 0.06, bits_victory),
        ('28-defeat', 'pulse and triangle / falling lament', 1.26, 0.42, 0.06, bits_defeat),
        ('29-counter', 'pulse / two rising blips', 0.16, 0.24, 0.01, bits_counter),
        ('30-counter-bad', 'pulse and triangle / two falling blips', 0.2, 0.26, 0.01, bits_counter_bad),
        ('31-walker', 'pulse and triangle / rising arpeggio and chord', 0.86, 0.34, 0.06, bits_walker),
        ('32-loyalty', 'pulse strike and rising blips', 0.3, 0.3, 0.02, bits_loyalty),
        ('33-reminder', 'pulse / two equal blips', 0.3, 0.24, 0.02, bits_reminder),
        ('34-alarm', 'pulse and triangle / two-note alarm', 0.66, 0.4, 0.03, bits_alarm),
        ('35-graveyard', 'pulse slide / triangle thud', 0.34, 0.26, 0.01, bits_graveyard),
        ('36-equip', 'noise and detuned pulses / clank and tick', 0.22, 0.32, 0.01, bits_equip),
        ('37-dice', 'noise ticks / slowing', 0.66, 0.28, 0.01, bits_dice),
        ('38-blocked', 'pulse rise / triangle stop', 0.28, 0.32, 0.01, bits_blocked),
        ('39-stack', 'noise snap and triangle thud', 0.16, 0.3, 0.01, bits_stack),
        ('40-stack-clear', 'pulse arpeggio up', 0.45, 0.26, 0.01, bits_stack_clear),
    ]),
    'fantasia': (((.031, 1), (.067, .7), (.113, .5), (.171, .3)), [
        ('01-card-draw', 'parchment and sparkle', .52, .26, .08, fantasy_draw),
        ('02-card-play', 'soft contact and harp', .60, .26, .08, fantasy_play),
        ('03-land', 'drum and open fifth', .66, .42, .12, fantasy_land),
        ('04-cast', 'harp glissando and bells', .95, .40, .16, fantasy_cast),
        ('05-impact', 'magic burst', .46, .44, .08, fantasy_impact),
        ('06-turn', 'brass call and timpani', .92, .44, .14, fantasy_turn_self),
        ('07-wing', 'feathers and chimes', .55, .26, .08, fantasy_wing),
        ('08-player-hit', 'deep blast and growl', .78, .48, .1, fantasy_player_hit),
        ('09-opponent-turn', 'low horns and drums', 1.0, .44, .14, fantasy_turn_opponent),
        ('10-ability', 'rune bells', .60, .32, .12, fantasy_ability),
        ('11-resolved', 'falling chimes', .36, .18, .1, fantasy_resolved),
        ('12-countered', 'drawn in, dissonant cut', .64, .36, .1, fantasy_countered),
        ('13-attack', 'sword sweep', .58, .36, .08, fantasy_attack),
        ('14-block', 'sword clang', .50, .40, .1, fantasy_block),
        ('15-heal', 'harp and choir', .92, .32, .14, fantasy_heal),
        ('16-poison', 'bubbles and dark drone', .66, .34, .08, fantasy_poison),
        ('17-shield', 'shimmering ward', .74, .30, .12, fantasy_shield),
        ('18-shatter', 'crystal shards and fading magic', .70, .40, .1, fantasy_shatter),
        ('19-untap', 'harp, three notes and sparkle', 0.55, 0.24, 0.08, fantasy_untap),
        ('20-sneak', 'cloak sweep and soft drum', 0.5, 0.3, 0.08, fantasy_sneak),
        ('21-blink', 'vanishing sparkle and bells', 0.8, 0.28, 0.14, fantasy_blink),
        ('22-bounce', 'rising air and harp', 0.55, 0.28, 0.08, fantasy_bounce),
        ('23-exile', 'fading choir of bells', 0.85, 0.26, 0.14, fantasy_exile),
        ('24-sacrifice', 'low drum and dark drone', 0.75, 0.4, 0.12, fantasy_sacrifice),
        ('25-life-loss', 'harp, three falling notes', 0.6, 0.26, 0.1, fantasy_life_loss),
        ('26-shuffle', 'riffle and sparkle', 0.95, 0.28, 0.1, fantasy_shuffle),
        ('27-victory', 'brass fanfare and bells', 1.5, 0.44, 0.16, fantasy_victory),
        ('28-defeat', 'falling horns and drums', 1.4, 0.44, 0.16, fantasy_defeat),
        ('29-counter', 'two rising rune chimes', 0.42, 0.24, 0.08, fantasy_counter),
        ('30-counter-bad', 'two dull falling bells', 0.42, 0.26, 0.08, fantasy_counter_bad),
        ('31-walker', 'harp rise and brass chord', 0.92, 0.34, 0.12, fantasy_walker),
        ('32-loyalty', 'rune bell and rising glints', 0.62, 0.3, 0.08, fantasy_loyalty),
        ('33-reminder', 'two glass chimes', 0.5, 0.24, 0.08, fantasy_reminder),
        ('34-alarm', 'tower bell and drum', 1.05, 0.42, 0.14, fantasy_alarm),
        ('35-graveyard', 'parchment and low harp', 0.55, 0.26, 0.08, fantasy_graveyard),
        ('36-equip', 'ringing blade and scabbard latch', 0.55, 0.34, 0.08, fantasy_equip),
        ('37-dice', 'wooden dice and a glint', 0.75, 0.3, 0.06, fantasy_dice),
        ('38-blocked', 'rising shimmer and muffled drum', 0.5, 0.32, 0.06, fantasy_blocked),
        ('39-stack', 'parchment slap and small chime', 0.3, 0.3, 0.06, fantasy_stack),
        ('40-stack-clear', 'airy sweep and rolled bells', 0.75, 0.26, 0.08, fantasy_stack_clear),
    ]),
    'aventura': (((.023, 1), (.051, .5)), [
        ('01-card-draw', 'pop and marimba', .26, .26, .03, cute_draw),
        ('02-card-play', 'bubble pop', .20, .26, .02, cute_play),
        ('03-land', 'marimba and spring', .44, .40, .04, cute_land),
        ('04-cast', 'marimba arpeggio and glitter', .62, .36, .06, cute_cast),
        ('05-impact', 'cartoon bonk', .24, .44, .02, cute_impact),
        ('06-turn', 'marimba jingle', .74, .40, .06, cute_turn_self),
        ('07-wing', 'fluttering whistles', .34, .24, .02, cute_wing),
        ('08-player-hit', 'big bonk and slide whistle', .60, .46, .04, cute_player_hit),
        ('09-opponent-turn', 'marimba, two falling notes', .64, .38, .06, cute_turn_opponent),
        ('10-ability', 'toy bell', .42, .30, .04, cute_ability),
        ('11-resolved', 'two bubbles', .16, .18, .02, cute_resolved),
        ('12-countered', 'slide whistle and poof', .50, .34, .04, cute_countered),
        ('13-attack', 'swish and zip', .30, .32, .02, cute_attack),
        ('14-block', 'spring boing', .44, .38, .03, cute_block),
        ('15-heal', 'twinkling bells', .62, .30, .06, cute_heal),
        ('16-poison', 'goopy bloops', .42, .32, .02, cute_poison),
        ('17-shield', 'bubble shimmer', .54, .30, .05, cute_shield),
        ('18-shatter', 'glass tinkles and pop', .40, .36, .03, cute_shatter),
        ('19-untap', 'two pops and marimba', 0.32, 0.24, 0.03, cute_untap),
        ('20-sneak', 'tiptoes and pop', 0.32, 0.3, 0.02, cute_sneak),
        ('21-blink', 'slide whistle out and back', 0.56, 0.28, 0.05, cute_blink),
        ('22-bounce', 'spring and pop', 0.32, 0.28, 0.02, cute_bounce),
        ('23-exile', 'rising whistle and twinkles', 0.52, 0.26, 0.05, cute_exile),
        ('24-sacrifice', 'falling bonk and marimba', 0.4, 0.38, 0.04, cute_sacrifice),
        ('25-life-loss', 'marimba, two falling notes', 0.36, 0.26, 0.03, cute_life_loss),
        ('26-shuffle', 'popping riffle', 0.72, 0.28, 0.03, cute_shuffle),
        ('27-victory', 'marimba jingle and glitter', 1.1, 0.42, 0.07, cute_victory),
        ('28-defeat', 'wah-wah horn', 1.2, 0.4, 0.06, cute_defeat),
        ('29-counter', 'rising pop and marimba', 0.24, 0.24, 0.02, cute_counter),
        ('30-counter-bad', 'falling pop and low marimba', 0.26, 0.26, 0.02, cute_counter_bad),
        ('31-walker', 'slide whistle and marimba chord', 0.82, 0.34, 0.05, cute_walker),
        ('32-loyalty', 'marimba seal and two pops', 0.42, 0.3, 0.03, cute_loyalty),
        ('33-reminder', 'two marimba boops', 0.4, 0.24, 0.03, cute_reminder),
        ('34-alarm', 'little alarm clock', 0.95, 0.4, 0.04, cute_alarm),
        ('35-graveyard', 'falling pop and low marimba', 0.38, 0.26, 0.02, cute_graveyard),
        ('36-equip', 'pop, clink and tick', 0.3, 0.32, 0.02, cute_equip),
        ('37-dice', 'bouncing pops', 0.7, 0.28, 0.02, cute_dice),
        ('38-blocked', 'pop and bonk', 0.32, 0.3, 0.02, cute_blocked),
        ('39-stack', 'pop, knock and tiny mallet', 0.2, 0.3, 0.02, cute_stack),
        ('40-stack-clear', 'marimba roll up', 0.55, 0.26, 0.02, cute_stack_clear),
    ]),
    'arena': (((.037, 1), (.083, .6), (.139, .35)), [
        ('01-card-draw', 'card snap', .16, .26, .02, arena_draw),
        ('02-card-play', 'heavy placement', .22, .30, .03, arena_play),
        ('03-land', 'earth and stone', .56, .46, .06, arena_land),
        ('04-cast', 'power gathers and lands', .92, .44, .1, arena_cast),
        ('05-impact', 'SFXMint burst / punchy hit', .48, .48, .04, arena_impact),
        ('06-turn', 'war drums and horn', 1.0, .46, .1, arena_turn_self),
        ('07-wing', 'heavy wing beats', .58, .30, .04, arena_wing),
        ('08-player-hit', 'SFXMint blast / slow, with rumble', 1.0, .50, .06, arena_player_hit),
        ('09-opponent-turn', 'low gong', 1.05, .44, .1, arena_turn_opponent),
        ('10-ability', 'arcane clicks', .26, .32, .03, arena_ability),
        ('11-resolved', 'low settle', .18, .20, .02, arena_resolved),
        ('12-countered', 'suppressed, glass snap', .40, .38, .04, arena_countered),
        ('13-attack', 'heavy rush', .46, .38, .04, arena_attack),
        ('14-block', 'shield clang', .54, .44, .06, arena_block),
        ('15-heal', 'warm pad and chimes', .72, .30, .08, arena_heal),
        ('16-poison', 'venom hiss and gurgle', .54, .34, .03, arena_poison),
        ('17-shield', 'force field', .64, .32, .06, arena_shield),
        ('18-shatter', 'heavy crash and debris', .72, .44, .05, arena_shatter),
        ('19-untap', 'two heavy swivels', 0.26, 0.26, 0.02, arena_untap),
        ('20-sneak', 'dark rush and landing', 0.4, 0.34, 0.04, arena_sneak),
        ('21-blink', 'vanish and return', 0.6, 0.3, 0.06, arena_blink),
        ('22-bounce', 'rush and snap', 0.3, 0.3, 0.03, arena_bounce),
        ('23-exile', 'rising power and pad', 0.78, 0.28, 0.08, arena_exile),
        ('24-sacrifice', 'altar slam and rumble', 0.8, 0.44, 0.06, arena_sacrifice),
        ('25-life-loss', 'dull drum and low horn', 0.46, 0.3, 0.04, arena_life_loss),
        ('26-shuffle', 'heavy riffle and thud', 0.95, 0.3, 0.04, arena_shuffle),
        ('27-victory', 'war drums and horn chord', 1.5, 0.46, 0.1, arena_victory),
        ('28-defeat', 'low gong and drums', 1.3, 0.46, 0.1, arena_defeat),
        ('29-counter', 'two metal tokens', 0.3, 0.26, 0.03, arena_counter),
        ('30-counter-bad', 'dull token and drum', 0.32, 0.3, 0.03, arena_counter_bad),
        ('31-walker', 'rising power and horn chord', 0.92, 0.36, 0.08, arena_walker),
        ('32-loyalty', 'struck metal seal and sweep', 0.6, 0.32, 0.05, arena_loyalty),
        ('33-reminder', 'two struck coins and drum', 0.45, 0.26, 0.05, arena_reminder),
        ('34-alarm', 'war horn blasts and drums', 0.95, 0.44, 0.08, arena_alarm),
        ('35-graveyard', 'drop and heavy earth', 0.5, 0.3, 0.04, arena_graveyard),
        ('36-equip', 'anvil strike and strap', 0.45, 0.36, 0.05, arena_equip),
        ('37-dice', 'bone dice on stone', 0.7, 0.3, 0.04, arena_dice),
        ('38-blocked', 'rising saw and shield thud', 0.4, 0.36, 0.04, arena_blocked),
        ('39-stack', 'card slam and low drum', 0.26, 0.34, 0.04, arena_stack),
        ('40-stack-clear', 'whoosh and brass-like chord', 0.65, 0.28, 0.05, arena_stack_clear),
    ]),
    'discreto': (((.029, 1),), [
        ('01-card-draw', 'paper tick', .08, .14, 0, quiet_draw),
        ('02-card-play', 'soft tap', .08, .16, 0, quiet_play),
        ('03-land', 'low tap', .12, .20, 0, quiet_land),
        ('04-cast', 'two soft notes rising', .24, .18, 0, quiet_cast),
        ('05-impact', 'muted thud', .14, .22, 0, quiet_impact),
        ('06-turn', 'two-tone chime rising', .42, .22, 0, quiet_turn_self),
        ('07-wing', 'air puff', .16, .14, 0, quiet_wing),
        ('08-player-hit', 'two muted thuds', .26, .26, 0, quiet_player_hit),
        ('09-opponent-turn', 'two-tone chime falling', .44, .22, 0, quiet_turn_opponent),
        ('10-ability', 'double click', .10, .16, 0, quiet_ability),
        ('11-resolved', 'faint tick', .08, .10, 0, quiet_resolved),
        ('12-countered', 'two notes falling', .19, .18, 0, quiet_countered),
        ('13-attack', 'soft swish', .24, .16, 0, quiet_attack),
        ('14-block', 'wood knock', .14, .20, 0, quiet_block),
        ('15-heal', 'soft rising glide', .32, .18, 0, quiet_heal),
        ('16-poison', 'low blop', .17, .18, 0, quiet_poison),
        ('17-shield', 'high ping', .32, .16, 0, quiet_shield),
        ('18-shatter', 'tiny ticks', .16, .16, 0, quiet_shatter),
        ('19-untap', 'soft turn', 0.1, 0.14, 0, quiet_untap),
        ('20-sneak', 'soft swish and tap', 0.17, 0.16, 0, quiet_sneak),
        ('21-blink', 'two high notes', 0.28, 0.14, 0, quiet_blink),
        ('22-bounce', 'short rising tone', 0.16, 0.16, 0, quiet_bounce),
        ('23-exile', 'soft rising tone', 0.32, 0.14, 0, quiet_exile),
        ('24-sacrifice', 'low muted thud', 0.18, 0.22, 0, quiet_sacrifice),
        ('25-life-loss', 'short falling tone', 0.26, 0.16, 0, quiet_life_loss),
        ('26-shuffle', 'tiny ticks', 0.25, 0.14, 0, quiet_shuffle),
        ('27-victory', 'three notes rising', 0.56, 0.22, 0, quiet_victory),
        ('28-defeat', 'three notes falling', 0.62, 0.22, 0, quiet_defeat),
        ('29-counter', 'tick and tiny rising tone', 0.14, 0.14, 0, quiet_counter),
        ('30-counter-bad', 'tick and tiny falling tone', 0.16, 0.16, 0, quiet_counter_bad),
        ('31-walker', 'soft rising tone and dyad', 0.62, 0.2, 0, quiet_walker),
        ('32-loyalty', 'small bell tap and glint', 0.24, 0.18, 0, quiet_loyalty),
        ('33-reminder', 'two soft equal notes', 0.32, 0.16, 0, quiet_reminder),
        ('34-alarm', 'three soft pulses', 0.6, 0.3, 0, quiet_alarm),
        ('35-graveyard', 'paper and falling note', 0.26, 0.18, 0, quiet_graveyard),
        ('36-equip', 'small metal tick', 0.14, 0.2, 0, quiet_equip),
        ('37-dice', 'few light ticks', 0.45, 0.18, 0, quiet_dice),
        ('38-blocked', 'rise and muted tap', 0.2, 0.18, 0, quiet_blocked),
        ('39-stack', 'muted tap', 0.1, 0.16, 0, quiet_stack),
        ('40-stack-clear', 'three soft notes', 0.4, 0.16, 0, quiet_stack_clear),
    ]),
    'taverna': (((.019, 1), (.043, .6)), [
        ('01-card-draw', 'card slide and snap', .14, .26, .03, tavern_draw),
        ('02-card-play', 'card slapped on wood', .14, .28, .04, tavern_play),
        ('03-land', 'heavy mug on the table', .32, .40, .05, tavern_land),
        ('04-cast', 'lute strum', .90, .38, .05, tavern_cast),
        ('05-impact', 'fist on table, mugs jump', .34, .44, .05, tavern_impact),
        ('06-turn', 'coin toss and bounce', .80, .38, .05, tavern_turn_self),
        ('07-wing', 'cloak flaps', .40, .24, .03, tavern_wing),
        ('08-player-hit', 'table crash and coins', .62, .48, .06, tavern_player_hit),
        ('09-opponent-turn', 'two low lute notes', .80, .40, .05, tavern_turn_opponent),
        ('10-ability', 'dice roll', .40, .30, .03, tavern_ability),
        ('11-resolved', 'one lute note', .46, .20, .04, tavern_resolved),
        ('12-countered', 'muted strum', .30, .34, .04, tavern_countered),
        ('13-attack', 'boots and swish', .34, .36, .04, tavern_attack),
        ('14-block', 'wooden shield knock', .22, .40, .05, tavern_block),
        ('15-heal', 'pour and toast', .80, .30, .05, tavern_heal),
        ('16-poison', 'bubbling cauldron', .70, .32, .03, tavern_poison),
        ('17-shield', 'spinning coin', .68, .28, .04, tavern_shield),
        ('18-shatter', 'mug breaking', .50, .40, .04, tavern_shatter),
        ('19-untap', 'cards straightened', 0.22, 0.24, 0.03, tavern_untap),
        ('20-sneak', 'tiptoes on boards', 0.32, 0.28, 0.03, tavern_sneak),
        ('21-blink', 'flourish and bar bell', 0.5, 0.28, 0.04, tavern_blink),
        ('22-bounce', 'card swept back', 0.2, 0.28, 0.03, tavern_bounce),
        ('23-exile', 'candle snuffed', 0.52, 0.26, 0.04, tavern_exile),
        ('24-sacrifice', 'log on the fire', 0.62, 0.4, 0.05, tavern_sacrifice),
        ('25-life-loss', 'two coins paid', 0.32, 0.26, 0.04, tavern_life_loss),
        ('26-shuffle', 'card riffle and tap', 0.9, 0.28, 0.04, tavern_shuffle),
        ('27-victory', 'strums and toast', 1.0, 0.42, 0.06, tavern_victory),
        ('28-defeat', 'slow lute descent', 1.6, 0.4, 0.06, tavern_defeat),
        ('29-counter', 'coins on the table', 0.28, 0.24, 0.03, tavern_counter),
        ('30-counter-bad', 'bone die on the boards', 0.22, 0.28, 0.03, tavern_counter_bad),
        ('31-walker', 'rolled lute chord and bell', 0.95, 0.34, 0.05, tavern_walker),
        ('32-loyalty', 'wax seal and ringing coin', 0.5, 0.3, 0.03, tavern_loyalty),
        ('33-reminder', 'two lute notes', 0.55, 0.24, 0.03, tavern_reminder),
        ('34-alarm', 'innkeeper handbell', 0.9, 0.4, 0.04, tavern_alarm),
        ('35-graveyard', 'card on the boards', 0.32, 0.26, 0.02, tavern_graveyard),
        ('36-equip', 'leather strap and buckle', 0.3, 0.32, 0.02, tavern_equip),
        ('37-dice', 'cup shaken and dice thrown', 0.8, 0.3, 0.02, tavern_dice),
        ('38-blocked', 'knock on a barred door', 0.28, 0.32, 0.03, tavern_blocked),
        ('39-stack', 'card slapped on the boards', 0.16, 0.3, 0.02, tavern_stack),
        ('40-stack-clear', 'lute strum up', 0.65, 0.26, 0.03, tavern_stack_clear),
    ]),
    'scifi': (((.041, 1), (.097, .6), (.157, .35)), [
        ('01-card-draw', 'data chirp', .10, .24, .03, scifi_draw),
        ('02-card-play', 'servo and click', .16, .26, .03, scifi_play),
        ('03-land', 'magnetic clamp', .38, .40, .05, scifi_land),
        ('04-cast', 'charge and release', .74, .36, .08, scifi_cast),
        ('05-impact', 'laser hit', .24, .42, .04, scifi_impact),
        ('06-turn', 'three rising beeps', .56, .38, .1, scifi_turn_self),
        ('07-wing', 'jet whoosh', .48, .26, .04, scifi_wing),
        ('08-player-hit', 'plasma blast', .66, .48, .06, scifi_player_hit),
        ('09-opponent-turn', 'alert, two low beeps', .54, .38, .08, scifi_turn_opponent),
        ('10-ability', 'keypad beeps', .12, .24, .04, scifi_ability),
        ('11-resolved', 'confirm bloop', .12, .18, .04, scifi_resolved),
        ('12-countered', 'error buzz', .40, .34, .04, scifi_countered),
        ('13-attack', 'two laser shots', .28, .36, .05, scifi_attack),
        ('14-block', 'energy deflect', .38, .38, .06, scifi_block),
        ('15-heal', 'rising shimmer', .52, .28, .08, scifi_heal),
        ('16-poison', 'geiger clicks and hum', .62, .30, .04, scifi_poison),
        ('17-shield', 'force field powering up', .62, .32, .06, scifi_shield),
        ('18-shatter', 'glitch breakdown', .38, .38, .05, scifi_shatter),
        ('19-untap', 'servo up and ping', 0.18, 0.24, 0.03, scifi_untap),
        ('20-sneak', 'cloaking hum', 0.26, 0.28, 0.04, scifi_sneak),
        ('21-blink', 'beam out and back', 0.48, 0.28, 0.06, scifi_blink),
        ('22-bounce', 'rising chirp', 0.22, 0.28, 0.03, scifi_bounce),
        ('23-exile', 'teleport', 0.58, 0.28, 0.08, scifi_exile),
        ('24-sacrifice', 'reactor drop', 0.55, 0.4, 0.06, scifi_sacrifice),
        ('25-life-loss', 'two falling beeps', 0.24, 0.26, 0.04, scifi_life_loss),
        ('26-shuffle', 'data shuffle', 0.7, 0.26, 0.04, scifi_shuffle),
        ('27-victory', 'rising beeps and chord', 1.24, 0.42, 0.1, scifi_victory),
        ('28-defeat', 'power down', 1.06, 0.42, 0.08, scifi_defeat),
        ('29-counter', 'increment beeps', 0.14, 0.24, 0.03, scifi_counter),
        ('30-counter-bad', 'two falling buzzes', 0.22, 0.26, 0.03, scifi_counter_bad),
        ('31-walker', 'power-up and synth chord', 0.92, 0.34, 0.08, scifi_walker),
        ('32-loyalty', 'ring-modulated seal and beeps', 0.36, 0.3, 0.04, scifi_loyalty),
        ('33-reminder', 'two notification tones', 0.36, 0.22, 0.04, scifi_reminder),
        ('34-alarm', 'klaxon sweeps', 0.92, 0.38, 0.06, scifi_alarm),
        ('35-graveyard', 'delete chirp and thud', 0.3, 0.26, 0.03, scifi_graveyard),
        ('36-equip', 'magnetic lock', 0.38, 0.32, 0.04, scifi_equip),
        ('37-dice', 'random-number ticks', 0.8, 0.26, 0.03, scifi_dice),
        ('38-blocked', 'access denied beeps', 0.28, 0.3, 0.03, scifi_blocked),
        ('39-stack', 'data block lock', 0.16, 0.28, 0.03, scifi_stack),
        ('40-stack-clear', 'queue cleared chirps', 0.5, 0.26, 0.04, scifi_stack_clear),
    ]),
}


def loudness(path):
    with wave.open(str(path), 'rb') as wav:
        pcm = array.array('h', wav.readframes(wav.getnframes()))
    return 20 * math.log10(math.sqrt(sum((sample / 32767) ** 2 for sample in pcm) / len(pcm)))


# Each cue sits near the loudness of the same cue in the classic set, so switching packs keeps the mix;
# square waves would otherwise sound far louder than physical materials at the same peak.
LOUDER = {'discreto': -4}
PEAK_LIMIT = .48


if __name__ == '__main__':
    # Optional pack and cue names render only those (the others stay byte-for-byte as they are).
    wanted = set(sys.argv[1:])
    packs = [pack for pack in PACKS if pack in wanted] or list(PACKS)
    cues = wanted - set(PACKS)
    for pack in packs:
        taps, designs = PACKS[pack]
        folder = OUT / pack
        folder.mkdir(exist_ok=True)
        for name, material, duration, peak, room, compose in designs:
            if cues and name not in cues:
                continue
            target = loudness(OUT / f'{name}.wav') + LOUDER.get(pack, 0)
            result = render(name, material, duration, peak, room, compose, out=folder, taps=taps)
            peak = min(PEAK_LIMIT, peak * 10 ** ((target - result['rmsDbFS']) / 20))
            result = render(name, material, duration, peak, room, compose, out=folder, taps=taps)
            print(json.dumps({'pack': pack, **result}))
