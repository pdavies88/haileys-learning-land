# Hailey's Learning Land

A free learning app for young children, with twenty games, built with Expo (SDK 58) and React Native. It runs on iPhone, iPad and Android, including Amazon Fire tablets. Everything works offline: no accounts, ads, purchases or tracking. Only the daily path progress, the sticker book and the grown-up settings are saved, on the device.

## The daily path

Home is today's path, built for children aged 4 to 7 with ADHD. The fox shows three or four short games in the same order every day: a warm-up, one or two learning games, then breathing. Each step takes about three minutes and ends on its own (`src/lib/path-plan.ts` sets when). A row of pictures at the top of each game shows this step and the next. Finishing the path gives a surprise sticker for the sticker book, which only grows: a missed day takes nothing away. After the path, "All games" opens the full list. Grown-ups choose three or four games and whether the full list opens before the path. Progress is kept on the device with `expo-sqlite/kv-store` (`src/lib/path.ts`).

On first launch the fox welcomes her out loud, then a grown-up types her name (shown on the path as "Hi, Hailey!") and picks the path length. Calm public domain piano recordings (Schumann's Kinderszenen and Bach's Goldberg Aria, in `assets/audio/music/`) play quietly at one steady volume on the menu screens and stop inside games; grown-ups can turn them off.

Generated storybook art goes in `assets/storybook/` (see its README for the style guide and prompts) and replaces the matching pictures with `npm run apply:art`.

The design follows research on young children with ADHD: a fixed visual routine, short steps, immediate effort-focused praise, no streaks or losses, plain screens, and an ending built into the app.

## Games

- **Magic letters:** learn to write uppercase and lowercase letters, the numbers 1 to 20 and short sight words on handwriting lines, stroke by stroke in the order children are taught (`src/content/strokes.ts`). A pen first shows how; then a green dot marks where each stroke starts and an arrow shows the way. A line only counts while it follows the stroke forward from the dot, so scribbling doesn't finish it. Buttons along the top open a grid to pick from. A finished shape "comes alive" ("A is for apple"), and the next one follows.
- **Word detective:** find the spoken sight word (Dolch pre-primer, then primer words), read a word and pick its picture, spell 3- to 5-letter words from letter tiles, and find rhymes.
- **Count & collect:** feed animals, find numbers up to 20, fill in missing numbers, compare groups (more or fewer), and add and take away within ten.
- **Art studio:** crayon, marker, glitter, 20 stamps and eraser, 10 big colors plus a rainbow, 3 sizes, Undo and Pictures buttons above the tools, a magic mirror for symmetrical drawings, and 100 coloring pages in six category tabs (`src/content/coloring.json`).
- **Flip & find:** a memory game that grows from 4 to 10 pairs. Every third board matches big letters to little letters.
- **Story shelf:** 28 picture books from Book Dash (CC BY 4.0). The narrator reads each page, lights up each word as it goes, and turns the page by itself.
- **Sound safari:** pick the picture that starts with a letter's sound, or pick the first letter of a picture.
- **Puzzle world:** pattern puzzles (AB, AAB, ABC and more), a shape sorter, and 4-, 9- and 16-piece jigsaws.
- **Build a story:** pick a hero, a place, a friend to meet and a magical object, and hear a story built from prerecorded sentences.
- **Little chef:** eight recipes with first, next and last steps. Find the right ingredient on a pantry shelf among other foods, add the number on the recipe card and tap Done (tap the bowl to take one out), stir with a spoon, bake, and sort fruit by color. Amounts and decoys grow with each recipe.
- **Shape quest:** hunt for shapes and colors. The hunts grow trickier as the levels go up.
- **Music maker:** four instruments that play the moment they're touched, with several fingers at once: a xylophone, a drum kit drawn like a real one (crash and hi-hat cymbals, two toms, snare, floor tom and bass drum), a piano with black keys, and a guitar you strum by swiping across the strings. Six songs (Hot Cross Buns, Mary Had a Little Lamb, Twinkle Twinkle, Row Row Row Your Boat, Old MacDonald and The Itsy Bitsy Spider) are played on the xylophone a note at a time: the next bar glows and the words light up, so the child sets the pace. "Hear it" plays the song first.
- **Follow me:** pads light up in a pattern, each with its own note, and the child taps them back in order. Colors mode has four colored pads; Shapes mode has shape pads, six once patterns get long. Each right answer adds a step; two misses make the next pattern shorter.
- **Stop and Go:** hold the big button to walk an animal to its prize, and let go when the light turns red. Greens and reds come in short and long turns, the narrator says each change a different way, from level 2 a yellow sometimes turns back to green, and from level 4 the light sometimes skips yellow. Holding on after red slides the animal back a little. Practises stopping on cue.
- **Breathe with me:** hold the balloon and breathe in while the narrator counts to four and the balloon fills; let go and breathe out for four while it shrinks. Four breaths fill a jar with stars.
- **Snail trail:** drag the snail along a winding path to its house. Going too fast makes it hide in its shell, so slow and steady is the only way home.
- **I spy:** find every star, heart or ladybug hidden among a busy jumble of pictures. Each round hides more among more.
- **Frog balance:** after the seesaw toy used in occupational therapy. A frog sits on one side of the board; pick small, medium or big frogs and tap spots on the other side until it's level. Heavier frogs and frogs further out tip it more, and the board swings to show it.

Every instruction is spoken aloud, and the speaker button repeats it. A right answer gets a success sound and confetti, with no spoken praise that could carry over into the next screen. Wrong answers get a gentle wiggle and "Let's try again!", never a buzzer, and after two misses an owl Help button offers a clue (it takes away a wrong choice, or plays the next letter's sound) without giving the answer. Games start at a level pitched for a five-year-old, move up after two first-try answers in a row, and ease off after two misses on one question. The current level shows next to the game's title. Answers respond the moment they're touched, treats and ingredients count every finger even when several tap at once, extra taps are ignored while a right answer is celebrated, and leaving a game cancels anything it was about to say.

The app is built to help a child who races ahead slow down. Spoken lines are short. A line already being said isn't restarted by mashing, and fast repeats of the same sound are dropped. Answer cards rest (dimmed) while the narrator asks the question or says "try again", so she listens before she taps. Mashing the screen (more than 16 touches in 3 seconds) brings up a short breathing break with a bubble that grows and shrinks; the Music maker and Art studio, where fast tapping is the point, leave it off (`src/components/calm-break.tsx`).

## How it's built

- **Routes:** Expo Router. `src/app/index.tsx` is the home screen, each game is a file in `src/app/games/`, and `src/app/grown-ups.tsx` holds the parental gate and app information.
- **Content:** `src/content/learning.ts` holds every letter, word, picture list and spoken line. The spoken lines are referred to by id through `say`, so the games and the audio generator always agree.
- **Drawing and tracing:** `@shopify/react-native-skia`. Letter tracing turns the letter in the Fredoka font into a shape and checks how much of it the finger has covered, rather than enforcing stroke order.
- **Audio:** `src/lib/audio.ts` plays one narrator queue (a new instruction replaces the old one) and overlapping sound effects with `expo-audio`.

## Generated assets

All pictures and sounds are generated on a Mac and committed, so the app never downloads anything.

```bash
npm run generate:pictures      # Fluent Emoji 3D -> assets/pics; assets/coloring-art/source line art -> src/content/coloring-outlines.json + assets/coloring previews
node scripts/import-stories.mjs  # Book Dash books -> assets/stories, src/content/stories.json, src/content/story-files.ts
npm run generate:speech-list   # src/content/learning.ts -> audio-tools/speech.json
npm run generate:audio         # sound effects and a few Kokoro words, then every spoken line (Qwen3-TTS) -> assets/audio, src/content/audio-files.ts
node scripts/import-stories.mjs --durations  # after generating audio: page narration lengths for word highlighting
npm run generate:brand         # app icon, splash and website logos
```

- **Pictures:** [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) 3D artwork by Microsoft (MIT). The generator fetches only the images it needs with a sparse git clone. The eraser and undo arrow have no fitting emoji, so they are drawn by hand in `assets/art/`. Coloring pages are hand-drawn line art generated with FLUX 3 Image Klein from `assets/coloring-art/subjects.json` (`scripts/generate_art.py`), saved in `assets/coloring-art/source/`, and traced into smooth vector outlines by `scripts/trace_lineart.py` (needs a small Python environment in `.art-venv/`: `python3 -m venv .art-venv && .art-venv/bin/pip install pillow numpy scipy potracer`). Art Studio draws the outlines with Skia, so they stay sharp at any size. potracer (GPL) runs only at build time.
- **Voice:** the narrator is [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) (Apache 2.0). A warm, slow voice for young children was designed once with the 1.7B VoiceDesign model and saved as `audio-tools/narrator-reference.wav`; `audio-tools/generate_speech_qwen.py` clones it for every line with the 0.6B Base model, so all lines share one voice. It needs a Python venv in the git-ignored `.tts2/venv-qwen` (`python3 -m venv .tts2/venv-qwen && .tts2/venv-qwen/bin/pip install qwen-tts soundfile`); the models download once into the Hugging Face cache. `npm run check:speech` transcribes every line with Whisper and lists any that came out wrong; speak those again with `generate_speech_qwen.py --retry 1`. Every line is in the narrator's voice. When a single word comes out wrong, speak it again with another seed (`--retry`) or add a respelling to `SOUNDS_LIKE` in `scripts/build-speech-list.mjs` ("zebra" is read as "zeebra"). `audio-tools/kokoro-lines.json` can still route a word to the [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) model (Apache 2.0) in `.tts/`, but it is empty. The app says letter names rather than phonetic letter sounds, which synthetic voices make sound odd.
- **Sound effects:** interface sounds and celebration jingles from [Kenney](https://kenney.nl) (CC0), downloaded once into `.cache/kenney/`. Instruments (xylophone, piano, drum kit and guitar strings) and the gentle "try again" sound are synthesized in `audio-tools/generate_audio.py`; `generate_audio.py sfx <name ...>` remakes just the named sounds.
- **Picture books:** [Book Dash](https://bookdash.org) books from [github.com/bookdash/bookdash-books](https://github.com/bookdash/bookdash-books), CC BY 4.0. Each book's creators are credited at the end of the book and on the grown-ups screen. Pictures are resized with `sips`; narration is generated with the app's voice.

## Commands

```bash
npx expo start          # dev server (development build)
npm run lint
npm run typecheck
npm test
```

## Releasing to TestFlight

Builds are made in the cloud with EAS (`eas.json`). The `production` profile increments the iOS build number on each build, tracked by EAS.

First time only:

```bash
npx eas-cli@latest init                      # links the project to your Expo account (adds extra.eas.projectId to app.json)
npx eas-cli@latest build:version:set -p ios  # only if builds were uploaded before: enter the last build number
```

Each release:

```bash
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

EAS asks for your Apple ID the first time and manages the signing certificates. If the app doesn't exist in App Store Connect yet, create it with bundle ID `com.pdavies.haileyslearningland`. Then paste the "What to Test" text from `store/app-store/metadata.md`.

Store listing text, privacy answers and screenshots (6.9-inch iPhone and 13-inch iPad) are in `store/app-store/`. Retake the screenshots after visible design changes.

## Releasing to the Amazon Appstore

Fire tablets get the app from the Amazon Appstore. The `production` profile builds an Android App Bundle (`.aab`) and increments the Android `versionCode` on each build, tracked by EAS.

```bash
npx eas-cli@latest build --platform android --profile production
```

EAS Submit doesn't support Amazon, so upload the `.aab` by hand in the Amazon Developer Console. `store/amazon/listing.md` lists every console field with its value, including Live App Testing for testers before release. The icons, promotional image and 1600 × 2560 screenshots in `store/amazon/` are built from the iPad screenshots by `.art-venv/bin/python scripts/amazon-store-assets.py`.

## Website

`docs/` is the GitHub Pages site with the privacy policy and support page that the app and store listings link to.

## License

Code: all rights reserved. Pictures: MIT (Fluent Emoji). Coloring pages and voice models: Apache License 2.0. Sound effects: CC0 (Kenney). Picture books: CC BY 4.0 (Book Dash and each book's creators). Font: SIL Open Font License.
