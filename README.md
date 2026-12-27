# Little by Little

A calm, mobile-friendly practice journal with a scratch-card reward. Write down what you practised, reveal a generated scene, and collect your unlocked pictures over time.

## Features

- One scratch card for each completed practice. Scratch with a mouse or touch; reveal the whole scene after about half the cover is cleared.
- Six original scenes drawn with Canvas—no downloaded images or third-party assets.
- A gallery of unlocked scenes and a daily practice streak.
- Practice notes, streak history, and collection saved in your browser with `localStorage`.
- Responsive layout for phones and desktop.

## Run locally

No build step, dependencies, or installation are needed. From the project folder, start a local web server:

```powershell
python -m http.server 8000
```

Open [http://localhost:8000](http://localhost:8000) in your browser. If Python is not installed, open `index.html` directly in a modern browser.

## Deploy with GitHub Pages

The `main` branch is configured to deploy automatically with GitHub Actions. In the repository's **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**. Each push to `main` then publishes the app at [https://neptune-glitch.github.io/Arena/](https://neptune-glitch.github.io/Arena/).

## Files

- `index.html` — page structure and accessible controls.
- `styles.css` — visual styling and responsive layout.
- `app.js` — Canvas scenes, scratch interaction, streaks, gallery, and local storage.

## Data and privacy

All practice notes and unlocked-scene data stay in the current browser's local storage. They are not synced to an account or shared across devices. Clearing browser data removes the saved collection.
