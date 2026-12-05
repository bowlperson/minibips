# MiniBreaker

[**Download MiniBreaker-Bip6.zab**](https://github.com/bowlperson/minibreaker/raw/refs/heads/main/downloads/MiniBreaker-Bip6.zab)

MiniBreaker is an offline arcade game for the **Amazfit Bip 6**. This build targets device source **10158337** at **390 × 450**, with Zepp OS API target **4.2.0**. The intended firmware is **4.6.0.3**.

## Install with Gadgetbridge

1. Tap the download link above on your Android phone.
2. With the Bip 6 connected in Gadgetbridge, open the file from Files and choose **FW/App installer**. You can also open Gadgetbridge's **FW/App installer** and use **Select file**.
3. Confirm the app install in Gadgetbridge. Open **MiniBreaker** from the watch's app list.

[Gadgetbridge installer](https://gadgetbridge.org/internals/features/installer/)

## Play

- Tap **Play**, then **Serve**. Drag across the playfield to move the paddle. On the serve screen, drag below the card to reposition the ball before launching.
- Hit with the edge of the paddle to steer. Break bricks in quick succession for up to a 5× streak. Bricks with two bright marks take two hits.
- Catch the mint **W** capsule for a wider paddle or the gold **S** for a one-use safety net.
- Tap **Ⅱ** to pause. The watch saves progress on pause and at each stage or life transition. Continuing after reopening the app starts with a fresh serve and preserves the board, score, and lives.
- Clear all six stages on three balls. The watch keeps your best score locally.

## Build

Install Node.js 20 or newer and npm, then run:

```sh
npm ci
npm run build
```

Zepp's package manager downloads its device catalog on the first build and writes the Bip 6 `.zab` to `dist/`. The app uses a local sideload ID, **8216307**. Keep the ID when rebuilding an update for a watch with MiniBreaker already installed, so the installer can identify the existing app and its saved data.

The native app uses prebuilt PNG sprites and retained Zepp OS widgets. Physics runs at a fixed 60 Hz, with a roughly 30 Hz rendering target while a ball is in play. The clock stops on the title, serve, pause, and results screens. The app does no networking and has no phone-side component.

To run the browser preview with the same game and art, serve this directory and open `/preview/`:

```sh
python3 -m http.server 3000
```

Original pixel art is already included. To regenerate it, run `python3 tools/draw_assets.py` with Pillow installed.
