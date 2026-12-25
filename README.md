# Photo Border

Pick photos, add a white border that makes each one square, and save copies that are all 2160 × 2160 pixels. Originals are never changed.

## Run it

    npm install
    npm start

Then scan the QR code with your phone (Expo Go app). Sign in to the same Expo account in Expo Go and on your computer (`npx expo login`). `npm run web` opens a browser preview.

## Where things are

- `App.tsx`: the editor and saving
- `src/Welcome.tsx`: the start screen
- `src/theme.ts`: colors and fonts
- `src/geometry.ts`: output size and border math
- `src/films.ts`: the film filters, their names and settings
- `src/drawPrint.ts`: draws the border and film color, for both the preview and the saved file
- `src/makeSquare.ts`: makes the full-size file
- `src/examples.ts`: the start screen photos and their credits; the pictures are in `assets/examples`
- `src/savePhoto.ts`: saves to the photo library

Check changes with `npm run typecheck` and `npm test`.

## Credits

Start screen photos, all [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) with a white border, film color and grain added:

- [Silos in an Appalachian Valley](https://www.flickr.com/photos/dok1/2632479202) by Don O’Brien
- [Cable Mill in Cades Cove](https://www.flickr.com/photos/leeco/9169832414) by Lee Coursey
- [Foothills Parkway, Tennessee](https://www.flickr.com/photos/jared422/15945375504) by Jared
- [Johnson Farm at Peaks of Otter](https://www.flickr.com/photos/coachdanny/4810378757) by Danny Thompson
- [Great Smoky Mountains](https://www.flickr.com/photos/8063840@N02/14921960528) by Greg Gilbert

The filters imitate the look of film stocks. This project is not connected with or endorsed by Kodak or Fujifilm.
