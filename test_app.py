import io
import unittest
from contextlib import redirect_stdout
from app import main
from pathlib import Path
from tempfile import TemporaryDirectory
from app import CrossingCounter, analyze
from generate_demo import generate


class ProjectTests(unittest.TestCase):
    def test_no_argument_demo(self):
        output = io.StringIO()
        with redirect_stdout(output):
            main([])
        self.assertIn(",down", output.getvalue())
        self.assertIn(",up", output.getvalue())

    def test_video_counts_both_directions(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / "demo.avi"
            generate(path)
            events = list(analyze(path))
        self.assertEqual(sorted(event["direction"] for event in events), ["down", "up"])
        self.assertEqual(len({event["track"] for event in events}), 2)

    def test_dead_band_and_one_event_per_track(self):
        counter = CrossingCounter(50)
        directions = [event["direction"] for frame, y in enumerate([43, 48, 54, 43])
                      for event in counter.update([(10, y)], frame)]
        self.assertEqual(directions, ["down"])


if __name__ == "__main__":
    unittest.main()
