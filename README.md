# Square Photos

Pick photos, add a white border that makes each one square, and save copies that are all 2160 × 2160 pixels. Originals are never changed.

## Run it

    npm install
    npm start

Then scan the QR code with your phone (Expo Go app). Sign in to the same Expo account in Expo Go and on your computer (`npx expo login`). `npm run web` opens a browser preview.

## Where things are

- `App.tsx`: the screen, border choices and colors
- `src/FilmStrip.tsx`: the film strip and red pencil circle
- `src/geometry.ts`: output size and border math
- `src/makeSquare.ts`: draws the photo on the white square
- `src/savePhoto.ts`: saves to the photo library

Check changes with `npm run typecheck` and `npm test`.
