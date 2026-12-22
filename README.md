# Kuzelan website

[Visit kuzelan.org](https://kuzelan.org/) or explore the [operating system research](https://github.com/kuzelan/kuzelan).

The interactive builder illustrates how a WebAssembly app could use a set of reusable services. It checks connections against three example recipes. It does not run WebAssembly, a kernel or a theorem prover.

## Run locally

Use Node.js 22 and npm. From the repository root, run the following commands.

```sh
npm ci
npm run dev
```

Drag the model to rotate it or focus the canvas and use the left and right arrow keys. Home resets the view. The labelled controls also work without WebGL. Try switching from the photo resizer to the shared notebook, checking connections and adding Identity.

## Build and test

```sh
npm run build
node --test tests/*.test.mjs
npm run preview
```

The build renders the homepage into `dist/client/index.html`. React adds interactivity and loads Three.js separately. On small screens and devices with a coarse pointer, the model loads on the first builder interaction. The static stack image remains until the first model frame. The sharing card and loading image in `public/assets/` are captures of the model.

The canonical URL is https://kuzelan.org/. Project and the builder share one page. Metadata lives in `index.html`, with crawler files in `public/`.

Keep `public/llms.txt` and `public/.well-known/ard.json` in sync with the project links. The ARD entry describes the research and its published evidence as JSON-LD.

## Deployment

Cloudflare Pages serves `dist/client`. Production uses the `main` branch. The build command runs the build and tests above. Keep credentials and local configuration out of the repository.

## Contributing and licensing

Follow the [Kuzelan contribution guide](https://github.com/kuzelan/.github/blob/main/CONTRIBUTING.md) and [security policy](https://github.com/kuzelan/.github/blob/main/SECURITY.md).

The original website code is available under the [BSD 2-Clause licence](LICENSE), following the main project. The Kuzelan name, [logo](https://github.com/kuzelan/.github/blob/main/profile/kuzelan.svg) and emblem are excluded from that grant. React, Three.js, Inter and IBM Plex Mono retain their [respective licences](public/licenses/). [Phosphor Icons](public/assets/modules/LICENSE.txt) are MIT licensed.
