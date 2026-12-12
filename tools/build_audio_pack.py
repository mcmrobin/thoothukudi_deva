#!/usr/bin/env python3
"""Rebuild the bundled audio pack: Kenney CC0 sound effects + espeak-ng Tamil voice lines.

  pip install espeakng_loader        # espeak-ng (GPL-3.0) as a library; only the generated audio is bundled
  # unzip kenney_digital-audio, kenney_impact-sounds, kenney_interface-sounds (kenney.nl, CC0) into ./kenney
  python3 tools/build_audio_pack.py ./kenney     # needs ffmpeg with libmp3lame
Edit PLAN below to change which sound or line goes into each file.
"""
import ctypes, wave, array, espeakng_loader as E
lib = ctypes.CDLL(E.get_library_path())
buf = array.array('h')
CB = ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.c_void_p)
@CB
def cb(wav, n, ev):
    if n > 0: buf.extend(wav[:n])
    return 0
sr = lib.espeak_Initialize(2, 0, E.get_data_path().encode(), 0)
lib.espeak_SetSynthCallback(cb)
def synth(text, out, voice='ta', rate=150, pitch=50):
    del buf[:]
    assert lib.espeak_SetVoiceByName(voice.encode()) == 0
    lib.espeak_SetParameter(1, rate, 0); lib.espeak_SetParameter(3, pitch, 0)
    t = text.encode('utf-8') + b'\0'
    lib.espeak_Synth(t, len(t), 0, 0, 0, 1, None, None)
    lib.espeak_Synchronize()
    with wave.open(out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(buf.tobytes())
    return len(buf)/sr

import os, subprocess, sys, glob, tempfile
K = sys.argv[1] if len(sys.argv) > 1 else 'kenney'  # folder holding the unzipped Kenney packs
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'audio'); TMP = tempfile.mkdtemp()
os.makedirs(TMP, exist_ok=True)
def sfx(name): return glob.glob(f'{K}/*/Audio/{name}.ogg')[0]
# file: (sfx name or None, spoken Tamil text or None, sfx gain, voice pitch)
PLAN = {
 'start_1': ('highUp', 'வணக்கம் நண்பர்களே! ஆட்டம் ஸ்டார்ட்!', 1, 50),
 'start_2': ('zapThreeToneUp', 'வணக்கம் நண்பர்களே! ஆட்டம் ஸ்டார்ட்!', .8, 60),
 'jump_1': ('phaseJump1', None, 1, 0), 'jump_2': ('phaseJump2', None, 1, 0), 'jump_3': ('pepSound1', None, 1, 0),
 'jetpack_1': ('phaserUp1', None, 1, 0), 'jetpack_2': ('phaserUp2', None, 1, 0),
 'macaroon_1': ('confirmation_001', None, 1, 0), 'macaroon_2': ('pluck_001', None, 1, 0),
 'parotta_1': ('confirmation_002', 'ஏங்கா... பொரிச்ச பரோட்டா!', 1, 55),
 'parotta_2': ('confirmation_003', 'ஆழ்வார் கடை சால்னா!', 1, 45),
 'pearl_1': ('glass_001', 'முயல் தீவு முத்து!', 1, 60),
 'coffee_1': ('pepSound2', 'ஃபில்டர் காபி, கருப்பட்டி!', 1, 50),
 'singam_power_1': ('powerUp1', 'ஓங்கி அடிச்சா ஒன்ற டன் வெயிட்டு டா!', .8, 35),
 'tvs50_1': ('powerUp2', 'டி வி எஸ் ஃபிஃப்டி டர்போ ரெடி!', .8, 50),
 'goli_ready_1': ('powerUp3', 'கோலி சோடா லோடட்!', .8, 50),
 'chill_1': ('powerUp4', 'கூமாப்பட்டி சில் மோட்!', .8, 55),
 'punch_hit_1': ('impactPunch_heavy_000', None, 1, 0),
 'punch_hit_2': ('impactPunch_heavy_001', 'போடா!', 1, 40),
 'soda_pop_1': ('drop_001', None, 1, 0), 'soda_pop_2': ('drop_002', None, 1, 0),
 'enemy_die_1': ('impactSoft_heavy_000', 'ஆஹான்!', 1, 55),
 'enemy_die_2': ('impactSoft_heavy_001', 'போடா டேய்!', 1, 45),
 'enemy_die_3': ('impactSoft_heavy_002', 'என்ன கொடுமை சரவணன் இது!', 1, 50),
 'nearmiss_1': (None, 'ஏங்கா... தப்பிச்சிட்டேன்!', 1, 60),
 'nearmiss_2': (None, 'மயிருல தப்பிச்சிட்டேன்!', 1, 55),
 'trophy_1': ('threeTone1', 'ட்ரோஃபி கிடைச்சுது!', 1, 55),
 'trophy_2': ('threeTone2', 'தூத்துக்குடி மாஸ் டா!', 1, 45),
 'death_1': ('lowDown', 'செத்து போயிட்டேன்! நான் செத்துட்டேன்!', 1, 40),
 'death_2': ('phaserDown1', 'என்ன பா இப்படி பண்ணிட்டீங்க!', 1, 50),
 'death_3': ('phaserDown2', 'ஆஹான்! முடியல!', 1, 45),
 'death_4': ('lowDown', 'வேணாம்... வலிக்குது... அழுதுருவேன்!', 1, 65),
 'death_5': ('phaserDown3', 'அரசியல்ல இதெல்லாம் சாதாரணமப்பா!', 1, 35),
 'death_6': ('lowDown', 'அய்யய்யோ போச்சு!', 1, 55),
 'clear_1': ('zapThreeToneUp', 'லெவல் க்ளியர்! தூத்துக்குடி மாஸ்!', .8, 50),
 'clear_2': ('zapThreeToneUp', 'லெவல் க்ளியர்! கூமாப்பட்டி கொண்டாட்டம்!', .8, 60),
 'gameover_1': ('lowThreeTone', 'என்ன வாழ்க்கை டா இது... கேம் ஓவர்', 1, 35),
 'gameover_2': ('lowThreeTone', 'என்ன வாழ்க்கை டா இது... கேம் ஓவர்', 1, 25),
 'combo_1': ('twoTone1', 'வேற லெவல் காம்போ!', 1, 55),
 'extralife_1': ('powerUp5', 'இன்னொரு உயிர்!', .8, 55),
 'achievement_1': ('threeTone2', None, 1, 0),
 'door_1': ('open_001', 'போ! போ!', 1, 50),
 'boss_flex_win_1': ('zapThreeToneUp', 'பணியுமாம் என்றும் பெருமை சிறுமை அணியுமாம் தன்னை வியந்து. வாழ்த்து சொல்லுங்க, வழியை மறைக்காதீங்க!', .7, 45),
 'boss_litter_win_1': ('threeTone1', 'துப்பார்க்குத் துப்பாய துப்பாக்கித் துப்பார்க்குத் துப்பாய தூஉம் மழை. குப்பை போடாதீங்க! பொது இடத்துல துப்பாதீங்க!', .7, 45),
 'boss_plastic_win_1': ('zapThreeToneUp', 'பிறர்க்கின்னா முற்பகல் செய்யின் தமக்கின்னா பிற்பகல் தாமே வரும். மஞ்சப்பை எடுங்க, பிளாஸ்டிக் பையை விடுங்க!', .7, 45),
 'boss_rider_win_1': ('zapThreeToneUp', 'வருமுன்னர்க் காவாதான் வாழ்க்கை எரிமுன்னர் வைத்தூறு போலக் கெடும். ஹெல்மெட் போடுங்க, சரியான பக்கம் போங்க!', .7, 45),
 'boss_vandal_win_1': ('zapThreeToneUp', 'மணிநீரும் மண்ணும் மலையும் அணிநிழற் காடும் உடைய தரண். மரத்துல பேர் எழுதாதீங்க, இயற்கையை காப்போம்!', .7, 45),
 'boss_water_win_1': ('zapThreeToneUp', 'நீரின்றி அமையாது உலகெனின் யார்யார்க்கும் வானின்று அமையாது ஒழுக்கு. தண்ணீரை வீணாக்காதீங்க!', .7, 45),
 'boss_horn_win_1': ('zapThreeToneUp', 'இனிய உளவாக இன்னாத கூறல் கனியிருப்பக் காய்கவர்ந் தற்று. தேவையில்லாம ஹாரன் அடிக்காதீங்க!', .7, 45),
 'boss_rumour_win_1': ('zapThreeToneUp', 'எப்பொருள் யார்யார்வாய்க் கேட்பினும் அப்பொருள் மெய்ப்பொருள் காண்பது அறிவு. உண்மை தெரியாம ஃபார்வர்ட் பண்ணாதீங்க!', .7, 45),
 'boss_start_1': ('lowThreeTone', 'பாஸ் வந்தாச்சு!', 1, 35),
 'boss_hit_1': ('impactPunch_heavy_002', None, 1, 0),
 'hurt_1': ('impactSoft_medium_000', 'அய்யோ!', 1, 60),
}
for name, (fx, text, gain, pitch) in PLAN.items():
    out = f'{OUT}/{name}.mp3'; ins = []; filt = []
    if fx:
        ins += ['-i', sfx(fx)]; filt.append(f'[0:a]aresample=44100,aformat=channel_layouts=mono,volume={gain}[s]')
    if text:
        wav = f'{TMP}/{name}.wav'; synth(text, wav, 'ta', 135 if name.startswith('boss_') and name.endswith('_win_1') else 165, pitch)
        vi = len(ins)//2; ins += ['-i', wav]
        delay = 150 if fx else 0
        filt.append(f'[{vi}:a]aresample=44100,aformat=channel_layouts=mono,highpass=f=120,volume=1.6,adelay={delay}[v]')
    if fx and text: filt.append('[s][v]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.95[o]')
    else: filt.append(f'[{"s" if fx else "v"}]anull[o]')
    cmd = ['ffmpeg','-y','-loglevel','error',*ins,'-filter_complex',';'.join(filt),'-map','[o]','-ac','1','-ar','44100','-c:a','libmp3lame','-b:a','96k',out]
    subprocess.run(cmd, check=True); print(name)
