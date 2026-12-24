# FlowLens · Intelligent Traffic Monitoring

[Open the live monitor](https://ruknuddin07.github.io/intelligent-traffic-monitoring/) · [Session analytics](https://ruknuddin07.github.io/intelligent-traffic-monitoring/#analytics) · [Original OpenCV replay](https://ruknuddin07.github.io/intelligent-traffic-monitoring/replay.html)

FlowLens counts movement across a line in a fixed camera view. Watch the six-lane highway simulation, try a short calibration clip or process your own footage directly in the browser.

## Check the counter in 10 seconds

1. Open **Change source → Run test clip**. The app decodes a local WebM fixture and measures motion from the pixels.
2. Look for **one downward and one upward** crossing. Open **Analytics** to filter the log by direction.
3. Use **Export CSV** for the full event log or **Save session** to revisit the totals in this browser.

The highway demo uses simulated vehicle positions with a 60-second preview. Press **Restart** to count from zero. Its counts illustrate the tracking logic and do not represent a real road.

## Use a camera or video

- Choose **Change source → Open video** for a browser-compatible MP4 or WebM. Choose **Use camera** to request video access on HTTPS or localhost. No microphone is requested.
- Keep the camera stationary and start with a clear background. Place the yellow line across the path of traffic by clicking the picture or dragging the slider. For sideways traffic, choose a vertical line in **Detection settings**.
- Adjust minimum object area and sensitivity to reduce noise. Applying settings restarts the count. Moving just the line preserves prior crossings.
- **Pause** freezes counting. Use **Stop camera** to release the device. The camera also stops when you leave the monitor or hide the tab. File playback pauses when the tab is hidden.
- The chart counts crossings in three-second intervals over the most recent minute. The event log records elapsed time, track ID, direction and line position. Snapshot downloads include the visible frame and tracking overlays.

### Privacy and limits

Camera frames and selected videos are processed on your device. The app has no footage upload endpoint. Saving a session stores only metadata and crossing events in local browser storage, up to 20 sessions subject to available space. Export before clearing browser data. Choose footage you have permission to process.

**This is a motion counter.** It cannot reliably distinguish vehicles from people, shadows or other moving objects. Close objects may merge, tracks may switch, and moving cameras or sudden lighting changes may give inaccurate counts. Avoid using it for enforcement or safety-critical decisions.

## How it works

The [browser engine](docs/engine.js) compares a 320 × 180 brightness grid with a slowly adapting background. It groups neighbouring foreground pixels, rejects small regions and associates centroids with predicted track positions. Each track can trigger one crossing after moving beyond a narrow band on both sides of the line. The highway simulation supplies positions directly to the tracker. Video and camera inputs use the pixel detector.

The separate [Python command-line tool](app.py) uses OpenCV and NumPy with a fixed background, median filtering and distance-based tracking. It reports frame numbers rather than elapsed seconds. Results can differ between implementations.

## Run locally

Serve the website from the project root with Python 3.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [localhost:8000](http://localhost:8000/). The browser app needs no build step, API key or Python packages.

### Python and OpenCV

Tested with Python 3.13. Create an environment with `python -m venv .venv`. Activate it with `.\.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` on macOS or Linux.

```sh
python -m pip install -r requirements.txt
python app.py
python app.py docs/calibration.webm --output crossings.csv
python generate_demo.py
python app.py data/demo.avi --line 0.5 --min-area 150 --output demo.csv
```

With no arguments, the CLI generates a temporary AVI and prints two crossings. For your own recording, replace the video path and choose an unused output path. The CSV contains the zero-based frame index, track ID and direction. Use `--line` for the vertical fraction and `--min-area` for the minimum moving region in pixels.

### Tests

```sh
python -m unittest discover -v
node --test test_monitor.cjs
```

The JavaScript tests use Node.js 22 and exercise the pixel detector, counting rules, tracking, time windows and simulation. The Python tests cover the original demo and crossing logic.

---

Built by [Khuzaima Ruknuddin](https://github.com/Ruknuddin07) with AI assistance. The highway background is AI-generated. Both test clips are synthetic. No third-party dataset or pretrained model is bundled. [OpenCV](https://opencv.org/) and [NumPy](https://numpy.org/) retain their own licences.
