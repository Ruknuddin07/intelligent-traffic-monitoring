"""Intelligent Traffic Monitoring command-line demo."""

import argparse
import sys
import csv
import math
from pathlib import Path
from tempfile import TemporaryDirectory

import cv2


class CrossingCounter:
    def __init__(self, line, max_distance=35, max_missed=4, dead_band=3):
        self.line = line
        self.max_distance = max_distance
        self.max_missed = max_missed
        self.dead_band = dead_band
        self.tracks = {}
        self.next_id = 1

    def side(self, point):
        distance = point[1] - self.line
        return 0 if abs(distance) <= self.dead_band else (1 if distance > 0 else -1)

    def update(self, points, frame):
        candidates = sorted(
            (math.dist(track["point"], point), identity, index)
            for identity, track in self.tracks.items()
            for index, point in enumerate(points)
        )
        assigned, used, events = set(), set(), []
        for distance, identity, index in candidates:
            if distance > self.max_distance:
                break
            if identity in assigned or index in used:
                continue
            assigned.add(identity)
            used.add(index)
            track = self.tracks[identity]
            point = points[index]
            side = self.side(point)
            if side and track["side"] and side != track["side"] and not track["counted"]:
                events.append(dict(frame=frame, track=identity, direction="down" if side > 0 else "up"))
                track["counted"] = True
            if side:
                track["side"] = side
            track.update(point=point, missed=0)

        for identity in self.tracks.keys() - assigned:
            self.tracks[identity]["missed"] += 1
            if self.tracks[identity]["missed"] > self.max_missed:
                del self.tracks[identity]

        for index, point in enumerate(points):
            if index not in used:
                self.tracks[self.next_id] = dict(
                    point=point, side=self.side(point), missed=0, counted=False)
                self.next_id += 1
        return events


def analyze(path, line_ratio=0.5, min_area=150):
    if not 0 < line_ratio < 1 or min_area <= 0:
        raise ValueError("Use a line ratio between 0 and 1 and positive minimum area.")
    video = cv2.VideoCapture(str(path))
    try:
        available, first = video.read()
        if not available:
            raise ValueError(f"Could not read video: {path}")
        background = cv2.cvtColor(first, cv2.COLOR_BGR2GRAY)
        counter = CrossingCounter(round(first.shape[0] * line_ratio))
        frame_index = 0
        while True:
            available, frame = video.read()
            if not available:
                break
            frame_index += 1
            current = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            mask = cv2.threshold(cv2.absdiff(background, current), 35, 255, cv2.THRESH_BINARY)[1]
            mask = cv2.medianBlur(mask, 5)
            count, _, stats, centroids = cv2.connectedComponentsWithStats(mask)
            points = [tuple(centroids[i]) for i in range(1, count)
                      if stats[i, cv2.CC_STAT_AREA] >= min_area]
            yield from counter.update(points, frame_index)
    finally:
        video.release()


def main(argv=None):
    if argv is None:
        argv = sys.argv[1:]
    parser = argparse.ArgumentParser()
    parser.add_argument("video", type=Path)
    parser.add_argument("--line", type=float, default=0.5)
    parser.add_argument("--min-area", type=int, default=150)
    parser.add_argument("--output", type=Path, required=True)
    if not argv:
        from generate_demo import generate

        try:
            with TemporaryDirectory() as directory:
                path = Path(directory) / "demo.avi"
                generate(path)
                print("frame,track,direction")
                for event in analyze(path):
                    print(f"{event['frame']},{event['track']},{event['direction']}")
        except (OSError, ValueError, RuntimeError, cv2.error) as error:
            parser.error(str(error))
        return
    args = parser.parse_args(argv)
    try:
        if args.video.resolve() == args.output.resolve():
            raise ValueError("Choose a separate output path.")
        events = list(analyze(args.video, args.line, args.min_area))
        with args.output.open("w", newline="", encoding="utf-8") as target:
            writer = csv.DictWriter(target, fieldnames=["frame", "track", "direction"])
            writer.writeheader()
            writer.writerows(events)
    except (OSError, ValueError, cv2.error) as error:
        parser.error(str(error))
    print(f"{len(events)} crossings written to {args.output}")


if __name__ == "__main__":
    main()
