# Square Photos

Pick photos, add a white border that makes each one square, and save copies that are all 2160 × 2160 pixels. Originals are never changed.

## Run it

    npm install
    npm start

Then scan the QR code with your phone (Expo Go app). Sign in to the same Expo account in Expo Go and on your computer (`npx expo login`). `npm run web` opens a browser preview.

## Where things are

- `App.tsx`: the screen, border choices and colors
- `src/geometry.ts`: output size and border math
- `src/films.ts`: the film filters, their names and settings
- `src/drawPrint.ts`: draws the border and film color, for both the preview and the saved file
- `src/makeSquare.ts`: makes the full-size file
- `assets/farm.jpg`: the start screen picture; if you replace it, change the credit in `App.tsx` too
- `src/savePhoto.ts`: saves to the photo library

Check changes with `npm run typecheck` and `npm test`.

## Credits

Start screen photo: [Silos in an Appalachian Valley](https://www.flickr.com/photos/dok1/2632479202) by Don O'Brien, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). A white border, film color and grain were added.

The filters imitate the look of film stocks. This project is not connected with or endorsed by Kodak or Fujifilm.
