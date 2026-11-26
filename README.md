# fMRI Explorer

An interactive 3D brain model for exploring anatomy and comparing resting-state and metaphor-task fMRI. Rotate or zoom the model, select a region for an explanation and quiz, and switch between Resting and Verbal to view the matching overlay and scan slice.

## Run locally

From this folder, run:

```sh
python -m http.server 8000 --directory dist
```

On Windows, use `py` instead of `python` if needed. Open http://localhost:8000 in a modern browser. The app is static and requires no package installation.

## Data and rendering

The displayed scan slices and exploratory overlays use publicly available [OpenNeuro Pragmatic Language data](https://openneuro.org/datasets/ds003481/versions/1.0.4), participant sub-064. The resting overlay shows correlation with a posterior midline seed. The verbal overlay shows an estimated metaphor-minus-literal BOLD contrast. These are exploratory single-participant results. The cortical surface uses the [FreeSurfer fsaverage reference](https://surfer.nmr.mgh.harvard.edu/fswiki/FsAverage), with approximately mapped fMRI values. The region labels are approximate teaching markers.

Three.js is vendored in `dist/`. Its license is in `dist/three-LICENSE.txt`.
