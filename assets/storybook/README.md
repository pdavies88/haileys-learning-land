# Storybook art

This folder holds the app's generated storybook art. A picture saved here replaces the glossy 3D emoji of the same name everywhere in the app.

## How to add art

1. Generate a picture with the prompts below.
2. Remove the background, so the PNG is transparent around the subject.
3. Save it here as a PNG named after the picture it replaces, in lowercase with dashes for spaces: `apple.png`, `teddy-bear.png`, `blue-diamond.png`. The names come from `src/content/pictures.json`.
4. Run `npm run apply:art`.
5. Reload the app.

Any size works. The script shrinks pictures to 256px and extra art to 512px. A file whose name is not a picture, such as `fox-wave.png`, becomes extra art that the app can use by name.

## The style

Every picture must look like it comes from the same picture book as the logo in `assets/brand/`.

- **Line:** hand-drawn outlines in warm dark brown, a little uneven, like ink from a dip pen. Never pure black.
- **Colour:** soft watercolour with light coloured-pencil texture. Use earthy, slightly muted colours: moss green, ochre, rust, dusk blue, plum and cream. Children aged 4 to 7 prefer soft, bright colours to dull or neon ones, so keep colours clear but not loud.
- **Shapes:** simple, rounded and chunky. A child must recognise the subject at 64 pixels.
- **One subject:** the subject alone, centred, filling about 80% of the square. No scenery, no ground shadow, no frame and no text.
- **Mood:** calm and friendly. Faces are gentle and smiling. Nothing scary, busy or glowing.

### Prompt for any picture

Swap the subject in brackets.

> A single [ripe red apple] for a children's picture book. Hand-drawn warm dark-brown ink outline, soft watercolour and coloured-pencil texture, muted earthy palette of moss green, ochre, rust, dusk blue and cream, simple rounded chunky shapes, gentle and friendly, centred on a plain white background, no shadow, no text, no border.

For animals and people, add: "with a small, kind smile and simple dot eyes."

### Keep the set consistent

Generated art drifts from picture to picture. These habits keep it together:

- Use the exact same prompt wording every time, and change only the subject.
- If your tool accepts a reference image, give it `assets/brand/logo-source.jpg` or a picture you have already approved.
- Put new pictures side by side with approved ones before saving them here. Redo any picture that has a different line weight, brighter colours, or a background.
- Check every picture at small size. Most pictures in the app show at 40 to 110 pixels.

## The fox

The fox is the guide on the daily path. It is the fox reading on the branch in the logo. Generate its poses from one reference so every pose is the same fox: orange-red fur, cream chest and tail tip, dark-brown paws, small round eyes and a soft smile.

> The same friendly red fox from the reference, [waving one paw hello], full body, for a children's picture book. Hand-drawn warm dark-brown ink outline, soft watercolour and coloured-pencil texture, muted earthy palette, simple rounded shapes, centred on a plain white background, no shadow, no text.

| File | Pose | Shown when |
| --- | --- | --- |
| `fox-wave.png` | waving one paw hello | the path greets her |
| `fox-cheer.png` | both paws up, cheering | a step or the whole path is done |
| `fox-point.png` | pointing to the side | showing the next step |
| `fox-sleep.png` | curled up asleep | the path is done for the day |

`fox-wave.png` is the one to make first. The app uses it for any pose not drawn yet.

## What to make first

There are 181 pictures. Make them in this order, so the screens she sees most change first.

1. **The fox:** `fox-wave`, `fox-cheer`, then `fox-point` and `fox-sleep`.
2. **The path and game cards:** `basket`, `ladybug`, `frog`, `stoplight`, `snail`, `butterfly`, `magnifier`, `lion`, `strawberry`, `chef`, `puzzle`, `cat`, `blue-diamond`, `footprints`, `balloon`, `paint`, `book`, `books`, `abacus`, `piano`, `bubbles`.
3. **Buttons:** `house`, `speaker`, `check`, `star`, `sparkles`, `lock`.
4. **Stickers:** `unicorn`, `rocket`, `rainbow`, `butterfly`, `lion`, `turtle`, `castle`, `dinosaur`, `owl`, `penguin`, `koala`, `panda`, `whale`, `octopus`, `elephant`, `monkey`, `tiger`, `zebra`, `bee`, `ladybug`, `snail`, `frog`, `kite`, `moon`, `sun`, `crown`, `flower`, `boat`, `drum`, `umbrella`.
5. **Everything else** in `src/content/pictures.json`.

Mixing styles on one screen looks unfinished. Replace a whole group before moving on.

## Licence

Check that the image generator's terms let you use its output in an app you publish. Record which tool made the art in `third-party/` and in the credits on the grown-ups screen.
