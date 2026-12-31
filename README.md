# Photo Border

Pick photos, choose a shape (3:4, 4:5, 1:1, 2:3, 9:16, 3:2 or 16:9), a filter and a border in any color, mixed with sliders or picked from the photo with the eyedropper, and save copies that are all the same shape and size. Changes apply to every photo, unless you turn on "Edit only this photo" for one. Copies keep the original's date, or count as taken today if you prefer. The grid shows all the photos together, cropped to 3:4 like an Instagram profile. You can share one photo or all of them, before or after saving. Expo Go can only share one at a time. Hold the preview to see the photo without its filter. The short side is always 2160 pixels. Originals are never changed.

## Run it

    npm install
    npm start

Then scan the QR code with your phone (Expo Go app). Sign in to the same Expo account in Expo Go and on your computer (`npx expo login`). `npm run web` opens a browser preview.

## Where things are

- `App.tsx`: the editor and saving
- `src/Welcome.tsx`: the start screen
- `src/theme.ts`: colors and fonts
- `src/Grid.tsx`: shows the photos together, like a profile page
- `src/geometry.ts`: print shapes, sizes and border math
- `src/films.ts`: the film filters, their names and settings
- `src/drawPrint.ts`: draws the border and film color, for both the preview and the saved file
- `src/makePrint.ts`: makes the full-size file and the on-screen preview
- `src/examples.ts`: the start screen photos and their credits; the pictures are in `assets/examples`
- `src/rotation.ts`: decides when the next start screen photo gets its turn
- `src/oneAtATime.ts`: opens big photos one after another, so memory doesn't run out
- `src/png.ts`: tells whether a photo has more than standard colors
- `src/remember.ts`: small notes kept between visits, such as the last settings
- `src/savePhoto.ts`: saves to the photo library and opens the share menu
- `src/color.ts`: color math for the custom border color
- `src/Mixer.tsx` and `src/Eyedropper.tsx`: mixing that color and picking it from the photo
- `src/settings.ts`: the border colors and width limits, and reading saved settings
- `src/takenDate.ts`: writes the original's date into the copy
- `src/whenOnScreen.ts`: pauses saving on iPhones while the app is in the background

Check changes with `npm run typecheck` and `npm test`. GitHub runs both on every pull request.

[Privacy policy](PRIVACY.md). Update it if the app ever starts collecting or sending anything.

## Credits

Start screen photos are all [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/), with a white border, film color and grain added. Each title, photographer and link is in [`src/examples.ts`](src/examples.ts), and the app shows them under the photo.

The filters are inspired by the look of classic photo films.

## License

`LICENSE-expo-template` only covers the Expo starter template this app began from. The app's own code has no open source license.
