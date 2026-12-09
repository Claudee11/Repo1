# Daymark

A calm, lightweight todo app for keeping the next steps in focus. Tasks are stored in this browser on this device; there are no accounts or server-side sync.

## Run locally

Requires Python 3 and a modern browser. From the project folder, start a static server:

```sh
python3 -m http.server 3000
```

Then open <http://localhost:3000>. Your tasks are saved in the browser's local storage.

## Test

Requires Node.js 18 or newer. Run the built-in test suite with:

```sh
npm test
```

Check JavaScript syntax with:

```sh
npm run check
```