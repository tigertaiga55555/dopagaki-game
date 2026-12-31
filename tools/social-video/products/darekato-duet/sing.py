"""Lets the free singing voices of VOICEVOX sing a score, without accompaniment.

  python3 products/darekato-duet/sing.py <score.json> <folder for the WAV files>     (from tools/social-video; needs numpy, soundfile, scipy)

A VOICEVOX engine has to run on this machine (http://127.0.0.1:50021), for example from the official container voicevox/voicevox_engine.
Videos must name the voices ("VOICEVOX:<name>"), see the terms of every voice.

Score: { "unit": seconds of one beat unit, "parts": { "<file name>": { "style": singer id, "teacher": 6000, "shift": semitones, "unit"?: ..., "clear"?: loudness of consonants, "notes": [[mora, MIDI note or null for a rest, units, options?], ...] } } }
  shift    the melody is worked out this much higher, where the teaching voice is at home, and brought back afterwards
  options  v vibrato depth in semitones, s scoop from below, f fall at the end, g loudness, c swelling of a long note
Next to every WAV file a JSON file holds when each sound is sung and how loud the voice is per video frame, which moves mouths and waveforms.
"""
import io
import json
import sys
import urllib.request

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

ENGINE, RATE = 'http://127.0.0.1:50021', 93.75


def call(path, body):
    request = urllib.request.Request(ENGINE + path, json.dumps(body).encode(), {'Content-Type': 'application/json'})
    return urllib.request.urlopen(request, timeout=300).read()


def sing(part, unit):
    notes, spans, clock = [{'key': None, 'frame_length': 12, 'lyric': ''}], [], 0.0
    for mora, key, units, *more in part['notes']:
        start, clock = round(clock * RATE), clock + units * unit
        length = round(clock * RATE) - start
        notes.append({'key': None if key is None else key + part['shift'], 'frame_length': length, 'lyric': mora if key else ''})
        spans.append((12 + start, 12 + start + length, key, more[0] if more else {}))
    notes.append({'key': None, 'frame_length': 60, 'lyric': ''})
    query = json.loads(call(f"/sing_frame_audio_query?speaker={part.get('teacher', 6000)}", {'notes': notes}))
    f0, volume = np.array(query['f0']), np.array(query['volume'])
    f0 *= 2 ** (-part['shift'] / 12)
    bend, gain = np.zeros(len(f0)), np.ones(len(f0))
    for a, b, key, o in spans:
        if key is None:
            continue
        n, t = b - a, np.arange(b - a) / RATE
        if 'v' in o:
            bend[a:b] += o['v'] * np.sin(2 * np.pi * o.get('hz', 5.6) * t) * np.clip((t - 0.22) / 0.3, 0, 1)
        if 's' in o:
            bend[a:b] -= o['s'] * np.exp(-t / 0.05)
        if 'f' in o:
            bend[a:b] -= o['f'] * np.clip((t - t[-1] + 0.2) / 0.2, 0, 1) ** 2
        gain[a:b] *= o.get('g', 1) * (1 + o.get('c', 0) * (np.sin(np.pi * np.clip(np.arange(n) / n, 0, 1)) - 0.3))
    clock = 0
    for p in query['phonemes']:  # consonants a little louder: sung words are hard to understand without accompaniment
        if p['phoneme'] not in ('pau', 'a', 'i', 'u', 'e', 'o', 'N', 'cl'):
            gain[max(0, clock):clock + p['frame_length']] *= part.get('clear', 1)
        clock += p['frame_length']
    query['f0'] = (f0 * 2 ** (bend / 12)).tolist()
    query['volume'] = (volume * np.convolve(np.pad(gain, 3, 'edge'), np.ones(7) / 7, 'valid')).tolist()
    query['outputSamplingRate'] = 44100
    sound, rate = sf.read(io.BytesIO(call(f"/frame_synthesis?speaker={part['style']}", query)))
    head = round(12 / RATE * rate)  # the score starts at 0 s; a consonant may begin slightly earlier
    lead = round(0.06 * rate)
    sound = sosfilt(butter(2, 90, 'highpass', fs=rate, output='sos'), sound)[head - lead:]
    clock, sounds = -12 / RATE, []
    for p in query['phonemes']:
        length = p['frame_length'] / RATE
        if p['phoneme'] != 'pau':
            sounds.append([round(clock, 3), round(clock + length, 3), p['phoneme']])
        clock += length
    return sound, rate, lead / rate, sounds


score = json.load(open(sys.argv[1]))
for name, part in score['parts'].items():
    sound, rate, lead, sounds = sing(part, part.get('unit', score['unit']))
    sound = sound / np.abs(sound).max() * 0.89
    sf.write(f'{sys.argv[2]}/{name}.wav', sound, rate, subtype='PCM_16')
    frames = [float(np.sqrt((sound[max(0, int((i / 30 + lead - 1 / 60) * rate)):int((i / 30 + lead + 1 / 60) * rate)] ** 2).mean())) for i in range(int((len(sound) / rate - lead) * 30))]
    json.dump({'lead': lead, 'seconds': len(sound) / rate - lead, 'sounds': sounds, 'level': [round(x / max(frames), 3) for x in frames]}, open(f'{sys.argv[2]}/{name}.json', 'w'))
    print(name, round(len(sound) / rate, 2), 's, sung until', sounds[-1][1])
