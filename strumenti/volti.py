"""Trova i punti del viso nelle figure (MediaPipe, Apache 2.0) e li scrive accanto: <nome>_<vista>.json

  pip install mediapipe pillow numpy
  python strumenti/volti.py CARTELLA face_landmarker.task
"""
import json, pathlib, sys
import mediapipe as mp, numpy as np
from PIL import Image
from mediapipe.tasks.python import BaseOptions, vision

def punti(L, im):  # se il viso e' piccolo si ritaglia la parte alta
    for box in ((0, 0, im.width, im.height), (0, 0, im.width, im.height // 2), (im.width // 6, 0, im.width * 5 // 6, im.height // 3)):
        c = im.crop(box); z = max(1, 700 / max(c.size)); q = c.resize((int(c.width * z), int(c.height * z)), Image.LANCZOS); r = L.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(np.asarray(q))))
        if r.face_landmarks: return [[round(p.x * c.width + box[0], 2), round(p.y * c.height + box[1], 2), round(p.z * c.width, 2)] for p in r.face_landmarks[0]]
if __name__ == '__main__':
    cart = pathlib.Path(sys.argv[1]); L = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path=sys.argv[2]), min_face_detection_confidence=.15))
    for p in sorted(cart.glob('*.png')):
        v = p.stem.split('_', 1)[1]
        if v not in ('f', 't0', 't1', 't2', 't3', 'ma', 'me', 'mo', 'oc'): continue
        im = Image.open(p).convert('RGBA'); c = Image.new('RGB', im.size, (128, 128, 128)); c.paste(im, (0, 0), im); q = punti(L, c)
        if q: p.with_suffix('.json').write_text(json.dumps(q))
        else: print('viso non trovato:', p.name)
