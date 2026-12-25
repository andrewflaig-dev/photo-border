# Square Photos

Pick photos, add a white border that makes each one square, and save copies that are all 2160 × 2160 pixels. Originals are never changed.

## Run it

    npm install
    npm start

Then scan the QR code with your phone (Expo Go app). Sign in to the same Expo account in Expo Go and on your computer (`npx expo login`). `npm run web` opens a browser preview.

## Where things are

- `App.tsx`: the screen, border choices and colors
- `src/geometry.ts`: output size and border math
- `src/looks.ts`: the photo looks (Ridge, Homestead, Tintype)
- `src/drawPrint.ts`: draws the border and look, for both the preview and the saved file
- `src/makeSquare.ts`: makes the full-size file
- `assets/blue-ridge.jpg`: the start screen picture; replace the file to change it
- `src/savePhoto.ts`: saves to the photo library

Check changes with `npm run typecheck` and `npm test`.
