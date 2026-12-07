# Intelligent Traffic Monitoring

An AI/ML portfolio project for Ruknuddin07, BE CSE (AI & ML), class of 2027.

Use OpenCV to estimate a static background, segment moving regions, associate centroids by distance, and count tracks crossing a horizontal line with a small dead band. Export one CSV row per track crossing.

## Setup

Use Python 3.13. From this project directory, create a virtual environment and install the dependencies.

```bash
python -m venv .venv
```

Activate it with `.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` on macOS or Linux.

```bash
python -m pip install -r requirements.txt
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
