# Intelligent Traffic Monitoring

Use OpenCV to estimate a static background, segment moving regions, associate centroids by distance, and count tracks crossing a horizontal line with a small dead band. Export one CSV row per track crossing.

## Run the demo

Generate a short clip in a temporary folder and print two crossings, one in each direction. This leaves no video or CSV behind.

Use the Run button in your editor or `python app.py` after installing the dependencies. The demo works from any working directory. Use `python app.py --help` to see the options for your own inputs.

## Setup

Use Python 3.13. From this project directory, create a virtual environment and install the dependencies.

```bash
python -m venv .venv
```

Activate it with `.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` on macOS or Linux.

```bash
python -m pip install -r requirements.txt
python app.py
```

## Example with explicit arguments

```bash
python generate_demo.py
python app.py data/demo.avi --output crossings.csv
python -m unittest discover -v
```

## Data

`generate_demo.py` produces a short synthetic AVI without downloading footage. Use a fixed-camera video you have permission to process. Start with a representative clear background frame. `--line` sets the vertical fraction of the image and `--min-area` controls the minimum blob size. The CSV contains frame index (starting at zero), track ID, and crossing direction.

## Limitations

Motion blobs can include shadows or pedestrians. Closely spaced objects can merge and identities can switch. The fixed-camera demo uses a clear initial frame and two synthetic vehicles. The counter is unsuitable for enforcement or safety-critical use.

## Attribution

Project code and fictional fixtures were created with AI assistance for this portfolio. No third-party dataset or pretrained model is bundled. Libraries used include [OpenCV](https://opencv.org/) and [NumPy](https://numpy.org/). Each library retains its own license.
