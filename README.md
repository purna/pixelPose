# PoseForge

A web-based character animator for creating pose animations.

## Features

- Pose characters with adjustable skeleton
- Create and save animations
- Import/export animations as JSON
- Various animation presets (walk cycles, run cycles, etc.)
- Adjustable view (rotate, zoom, perspective)
- Different body types (adult male, female, child, quadruped)
- Onion skinning for animation preview
- Grid and labels for reference

## Getting Started

Simply open `index.html` in a web browser to start using the application.

## Project Structure

- `index.html`: Main HTML file
- `css/`: Stylesheets
- `js/`: JavaScript files
- `data/`: Body definitions and animation presets
- `assets/`: Character part art, icons, and example output (`example-poses-sheet.png` — a sprite sheet of the male attack/defend pose cycles, generated straight from the app's own Export → Sprite Sheet)
- `fonts/`: Font files

### Sprite sheets

Load any animation preset, then use **Export ▾ → Sprite Sheet (PNG)** to render every frame of
the posed character into a transparent grid PNG (labels included) together with a companion
`_sheet.json` atlas (cell size, fps, frame order). For open-licensed third-party sheets to slice
with the built-in Slicer, the Sprite settings panel links to CC0 sources (Kenney, OpenGameArt,
itch.io).

## Development

This project uses plain HTML, CSS, and JavaScript. No build steps are required.

Open `index.html` in a browser to run the application.

## License

MIT