# Motiondex

Every free web and app animation in one place. Watch it move, copy the code, ship it.

**Live site:** https://josefloresdesign.github.io/motiondex/

- **Catalog:** animations from Tailwind CSS, Animate.css, Magic UI, Motion, GSAP, LottieFiles, Rive, Reanimated, flutter_animate, SwiftUI, Jetpack Compose and more, with code for several stacks.
- **Originals (Beta):** animations made for Motiondex, free under MIT.
- **Psychology:** research and UX laws that explain why good motion works.

Built with [Space DS](https://github.com/josefloresdesign/space-ds). Plain HTML, CSS and JavaScript. No build step.

## Project structure

| File | What it holds |
|---|---|
| `index.html` | Page structure: header, catalog, Psychology, Sources, legal, footer |
| `css/space-ds-tokens.css` | Space DS tokens (colors, type, spacing) |
| `css/styles.css` | Site styles and the CSS previews of every animation |
| `js/app.js` | Filters, search, detail panel, customizer, routing |
| `data/animations.json` | Every animation and every source |
| `data/psychology.json` | Studies and UX laws on the Psychology page |

## Add an animation

Add an entry to the `animations` array in `data/animations.json`:

```json
{
  "id": "my-loader",
  "name": "My loader",
  "src": "Library name",
  "tech": "CSS",
  "plat": ["Web"],
  "cat": "Loader",
  "beh": "Loop",
  "deps": [],
  "lic": "MIT",
  "url": "https://link-to-the-original",
  "sec": "Docs › Section › Exact page",
  "demo": "<div class=\"my-loader\"></div>",
  "stacks": [
    { "label": "CSS", "lang": "css", "code": ".my-loader { … }" }
  ]
}
```

- `beh` is `Loop`, `Once` or `On interaction`.
- `demo` is the HTML of the preview. Its CSS goes in `css/styles.css`.
- Add one item to `stacks` for every version you have (CSS, Tailwind, React, SwiftUI, Flutter, Compose…).

## Run it locally

The page loads its data with `fetch`, so open it through a local server instead of double-clicking the file:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Ownership

Motiondex is an index. Each third-party animation belongs to its author and keeps its own license, linked on every animation. If you made one and want it removed or the credit fixed, reach out on [LinkedIn](https://www.linkedin.com/in/josefloresdesign/).

## License

The site's own code and the Originals are MIT. See [LICENSE](./LICENSE).

Made by [José Flores](https://www.linkedin.com/in/josefloresdesign/).
