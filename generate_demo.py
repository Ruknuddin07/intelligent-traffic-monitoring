from pathlib import Path

import cv2
import numpy as np


def generate(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    writer = cv2.VideoWriter(str(path), cv2.VideoWriter_fourcc(*"MJPG"), 20, (320, 200))
    if not writer.isOpened():
        writer.release()
        raise RuntimeError("Could not open the MJPG video encoder.")
    try:
        background = np.full((200, 320, 3), 45, dtype=np.uint8)
        cv2.line(background, (160, 0), (160, 199), (95, 95, 95), 2)
        writer.write(background)
        for step in range(40):
            scene = background.copy()
            for x, y in [(90, 20 + 4 * step), (220, 175 - 4 * step)]:
                cv2.rectangle(scene, (x - 12, y - 8), (x + 12, y + 8), (210, 210, 210), -1)
            writer.write(scene)
    finally:
        writer.release()


if __name__ == "__main__":
    generate(Path(__file__).parent / "data/demo.avi")
