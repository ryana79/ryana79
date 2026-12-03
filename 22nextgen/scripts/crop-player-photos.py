#!/usr/bin/env python3
"""Crop a registration photo into a 4:5 player-card portrait.

Faces that are large enough and near the middle of the photo are kept, with
the head near the top. Phone screenshots lose their black bars. A full-body
shot is tightened to the upper body instead of a tiny player in a big field.

    python scripts/crop-player-photos.py input.jpg output.jpg
"""
from __future__ import annotations

import sys
import urllib.request
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageFile, ImageOps

ImageFile.LOAD_TRUNCATED_IMAGES = True

MODEL = Path("/tmp/yunet.onnx")
MODEL_URL = "https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx"


def model_path() -> str:
    if not MODEL.exists() or MODEL.stat().st_size < 10000:
        urllib.request.urlretrieve(MODEL_URL, MODEL)
    return str(MODEL)


def trim_letterbox(im: Image.Image, thresh: int = 22) -> Image.Image:
    lum = np.asarray(im).mean(axis=2)

    def bounds(values: np.ndarray) -> tuple[int, int]:
        idx = np.where(values > thresh)[0]
        if len(idx) < 10:
            return 0, len(values)
        return int(idx[0]), int(idx[-1]) + 1

    top, bottom = bounds(lum.mean(axis=1))
    left, right = bounds(lum.mean(axis=0))
    if bottom - top < 40 or right - left < 40:
        return im
    return im.crop((left, top, right, bottom))


def clamp(im: Image.Image, left: float, top: float, width: float, height: float) -> Image.Image:
    image_w, image_h = im.size
    width, height = int(width), int(height)
    if width < 2 or height < 2:
        return im
    if width > image_w:
        width = image_w
        height = int(width * 5 / 4)
    if height > image_h:
        height = image_h
        width = int(height * 4 / 5)
    width = min(width, image_w)
    height = min(height, image_h)
    left_i = max(0, min(int(left), image_w - width))
    top_i = max(0, min(int(top), image_h - height))
    return im.crop((left_i, top_i, left_i + width, top_i + height))


def detect_face(im: Image.Image) -> tuple[int, int, int, int] | None:
    bgr = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2BGR)
    height, width = bgr.shape[:2]
    detector = cv2.FaceDetectorYN.create(model_path(), "", (width, height), 0.6, 0.3, 5000)
    detector.setInputSize((width, height))
    _, faces = detector.detect(bgr)
    if faces is None or len(faces) == 0:
        return None

    def usable(face: np.ndarray) -> bool:
        face_w, face_h = float(face[2]), float(face[3])
        center_x = (float(face[0]) + face_w / 2) / width
        center_y = (float(face[1]) + face_h / 2) / height
        large = face_w >= width * 0.08
        centered = 0.22 <= center_x <= 0.78 and center_y <= 0.7 and face_w >= width * 0.045
        return large or centered

    candidates = [face for face in faces if usable(face)]
    if not candidates:
        return None
    best = max(candidates, key=lambda face: float(face[2]) * float(face[3]) * (1.2 - abs((float(face[0]) + float(face[2]) / 2) / width - 0.5)))
    return int(best[0]), int(best[1]), int(best[2]), int(best[3])


def foreground_box(im: Image.Image) -> tuple[int, int, int, int] | None:
    hsv = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2HSV)
    hue, sat, val = hsv[:, :, 0], hsv[:, :, 1], hsv[:, :, 2]
    green = (hue > 32) & (hue < 98) & (sat > 30) & (val > 30)
    dark = val < 32
    mask = (~(green | dark)).astype(np.uint8) * 255
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((31, 15), np.uint8))
    count, _, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    image_w, image_h = im.size
    area_img = image_w * image_h
    best: tuple[int, int, int, int] | None = None
    best_score = 0.0
    for index in range(1, count):
        x, y, w, h, area = (int(n) for n in stats[index])
        if area < area_img * 0.03 or area > area_img * 0.75 or w > h * 2.2:
            continue
        center_x = (x + w / 2) / image_w
        score = area * (h / max(w, 1)) * (1.2 - abs(center_x - 0.5))
        if score > best_score:
            best_score = score
            best = (x, y, w, h)
    return best


def crop_player(im: Image.Image) -> Image.Image:
    im = trim_letterbox(ImageOps.exif_transpose(im).convert("RGB"))
    image_w, image_h = im.size
    face = detect_face(im)
    if face:
        x, y, w, h = face
        crop_w = max(w / 0.32, h * 2.5, image_w * 0.46)
        crop_h = crop_w * 5 / 4
        return clamp(im, x + w / 2 - crop_w / 2, y - crop_h * 0.14, crop_w, crop_h)
    box = foreground_box(im)
    if box:
        x, y, w, h = box
        if h > w * 1.35:
            crop_h = h * 0.78
            crop_w = max(crop_h * 4 / 5, w * 1.4)
            crop_h = crop_w * 5 / 4
            if crop_h > h * 0.95:
                crop_h = h * 0.95
                crop_w = crop_h * 4 / 5
            return clamp(im, x + w / 2 - crop_w / 2, y - h * 0.03, crop_w, crop_h)
        crop_w = max(w * 1.35, image_w * 0.5)
        crop_h = crop_w * 5 / 4
        return clamp(im, x + w / 2 - crop_w / 2, y - crop_h * 0.06, crop_w, crop_h)
    crop_w = min(image_w, image_h * 4 / 5)
    return clamp(im, (image_w - crop_w) / 2, 0, crop_w, crop_w * 5 / 4)


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("usage: crop-player-photos.py input.jpg output.jpg")
    source = Image.open(sys.argv[1])
    cropped = crop_player(source)
    cropped = cropped.resize((800, 1000), Image.Resampling.LANCZOS)
    Path(sys.argv[2]).parent.mkdir(parents=True, exist_ok=True)
    cropped.save(sys.argv[2], "JPEG", quality=84, optimize=True)


if __name__ == "__main__":
    main()
