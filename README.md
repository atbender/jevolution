# Jevolution

[Play Jevolution](https://atbender.github.io/jevolution/) · [Jump to the rematch](https://atbender.github.io/jevolution/#play)

Can you find the mark that fooled Jev?

This is an independent entry for [Zach’s TypeSafe logo challenge](https://x.com/prodnotgod/status/2132626327610278035). The game runs entirely in a browser. You can inspect the real model decisions and reproduce the experiments with Node.js.

## Play offline

Use Node.js 22.17 or newer and the zip utility. After cloning or extracting the source, run the following commands.

```sh
npm ci
npm run build
```

Open `dist/index.html` directly in a browser. It includes the art, fonts, game logic, decisions, and a downloadable source archive. There are no runtime network requests or API keys. Personal bests stay in local storage when available.

## What happened

1. **Hunt.** Threshold the red channel of the [original puzzle](https://pbs.twimg.com/media/HZicDELakAAsa1W.jpg?name=orig). Group connected pixels, discard tiny fragments, then count enclosed background pockets. Keep shapes with at least half as many pockets as the [TypeSafe reference](https://framerusercontent.com/images/kcuF2BEp5XaVfkmFB634IPRKQH0.png). This puzzle-specific heuristic reduced 1,542 regions to ten finalists. It can miss broken marks.
2. **Verify.** Jev 1.14 saw the ten normalized crops as image options, with no coordinates. It picked H and then C in reverse order. Both decisions assigned the same crop 99% probability. The original mark is 21 × 28 pixels with its upper left at (1176, 600). See [the two decisions](result.json). The solver never reads the test fixture.
3. **Evolve.** A bit mask toggles lines on a traced TypeSafe symbol. Each first generation starts with eight different five-edit variants. Jev gets a reference and eight fakes and chooses the closest one. Two elites survive. Children inherit edges from the top three by Jev probability, with a mutation that can add or restore a line. Repeated variants and the exact original are excluded. The fitness percentages describe a choice among fakes.
4. **Rematch.** Insert one original and shuffle. Jev sees both a list of nine separate image options and, in a different call, a single 3 × 3 grid with nine position choices. The player faces the recorded grid decision with the same marks and positions. One point per correct answer. Equal scores draw. The clock tracks personal bests and has no effect on points.

The [archived tournament](data/league.json) contains four seeded series of five rounds, including probabilities, positions, parents, usage, and timings. Jev scored 20/20 on the separate icons and 18/20 on the grids. Both misses were in generation five. The game opens on series 02 so the first rematch is winnable. Pick another series to try new boards. This is a small demonstration on selected shapes. The two input formats also differ in scale and wording.

## Reproduce and test

```sh
npm test
npm run verify
npm run film
```

The tests reconstruct every generation using its recorded decisions and check all boards for duplicate drawings. The browser checks use local Chrome via Playwright. Run the build before browser checks or film rendering. The film script also needs FFmpeg with libx264 and AAC. It makes a 30-second trailer in `dist/Jevolution.mp4` with a synthesized score. The hunt and evolution sequences are replays paced for viewing.

## Run new decisions

All three commands below do an offline dry run by default.

```sh
npm run hunt
npm run evolve
npm run arena
```

For live runs, set `OPENROUTER_API_KEY` in the shell environment. These calls use [Jev through OpenRouter’s Decisions API](https://openrouter.ai/docs/guides/community/multimodal-decisions) and consume credits.

```sh
npm run hunt -- --live
npm run evolve -- --live
npm run arena -- --live --trained
npm run build
```

Hunt makes two calls and saves a timestamped report in `runs/`. The site uses the archived `result.json`. Evolve makes 40 calls, writing four completed series to `runs/training.json`. Arena makes 20 calls and replaces `data/league.json` after every request succeeds. Omit `--trained` to rescore the existing boards. A new model run can change the rankings, results and difficulty. The recorded counts, default series and browser test expectations describe the bundled release.

## Credits

Challenge image by [@prodnotgod](https://x.com/prodnotgod/status/2132626327610278035). TypeSafe name and mark belong to [TypeSafe AI](https://typesafe.ai). Manrope and IBM Plex Mono are bundled with their font licenses in the built HTML. The project is unaffiliated with TypeSafe and OpenRouter.
