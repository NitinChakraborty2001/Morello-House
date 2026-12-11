# Morello House — Chocolate & Kirsch

Interactive scroll-driven landing page for **Morello House**, featuring smooth scrolling, WebCodecs-powered canvas video scrubbing, and bespoke typography.

## Project Structure

```text
Morello House/
├── index.html                        # Main HTML entrypoint
├── ReadMe.md                         # Project documentation
└── Assets/
    ├── Favicon.png                   # Site favicon
    ├── CSS/
    │   └── Style.css                 # Stylesheet and local @font-face declarations
    ├── Fonts/
    │   ├── Inter-Variable.woff2      # Inter variable font (weights 400–600)
    │   └── Prata-Regular.woff2       # Prata display serif font (weight 400)
    ├── Image/
    │   └── Morello-House-Hero-Image.webp  # Local hero still image (preloaded fallback)
    ├── JavaScript/
    │   └── Script.js                      # Scroll choreography, UI interactions, and Web Worker video decoder
    └── Video/
        └── Morello-House-Hero-Video.mp4   # Local hero video asset for frame-by-frame canvas scrubbing
```

## External Dependencies

- **Lenis** (`lenis@1.1.13` via unpkg) — smooth scroll engine
- **MP4Box.js** (`mp4box@0.5.2` via unpkg, loaded inside the Web Worker) — client-side MP4 demuxing for WebCodecs `VideoDecoder`

## Running Locally

Because `Assets/JavaScript/Script.js` fetches `Assets/Video/Morello-House-Hero-Video.mp4` from a Web Worker, serve the project over a local HTTP server rather than opening `index.html` directly via `file://`:

```bash
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in a modern browser with WebCodecs support.
