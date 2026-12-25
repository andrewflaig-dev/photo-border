# Photo Border

Pick photos, choose a shape (1:1, 4:5, 2:3, 9:16, 3:2 or 16:9), and save copies with a white border that are all the same shape and size. The short side is always 2160 pixels. Originals are never changed.

## Run it

    npm install
    npm start

Then scan the QR code with your phone (Expo Go app). Sign in to the same Expo account in Expo Go and on your computer (`npx expo login`). `npm run web` opens a browser preview.

## Where things are

- `App.tsx`: the editor and saving
- `src/Welcome.tsx`: the start screen
- `src/theme.ts`: colors and fonts
- `src/geometry.ts`: print shapes, sizes and border math
- `src/films.ts`: the film filters, their names and settings
- `src/drawPrint.ts`: draws the border and film color, for both the preview and the saved file
- `src/makePrint.ts`: makes the full-size file and the on-screen preview
- `src/examples.ts`: the start screen photos and their credits; the pictures are in `assets/examples`
- `src/png.ts`: tells whether a photo has more than standard colors
- `src/savePhoto.ts`: saves to the photo library
- `src/whenOnScreen.ts`: pauses saving on iPhones while the app is in the background

Check changes with `npm run typecheck` and `npm test`.

[Privacy policy](PRIVACY.md). Update it if the app ever starts collecting or sending anything.

## Credits

Start screen photos, all [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) with a white border, film color and grain added:

- [Silos in an Appalachian Valley](https://www.flickr.com/photos/dok1/2632479202) by Don O’Brien
- [Cable Mill in Cades Cove](https://www.flickr.com/photos/leeco/9169832414) by Lee Coursey
- [Foothills Parkway, Tennessee](https://www.flickr.com/photos/jared422/15945375504) by Jared
- [Johnson Farm at Peaks of Otter](https://www.flickr.com/photos/coachdanny/4810378757) by Danny Thompson
- [Great Smoky Mountains](https://www.flickr.com/photos/8063840@N02/14921960528) by Greg Gilbert
- [Blackwater Falls, West Virginia](https://www.flickr.com/photos/jsf306/4206229077) by Jeff Futo
- [Deer in Cades Cove](https://www.flickr.com/photos/leeco/9169856950/) by Lee Coursey
- [Tobacco farming in Kentucky](https://www.flickr.com/photos/armydre2008/3974881741) by frankieleon
- [Mabry Mill in fall](https://www.flickr.com/photos/43557956@N00/89414303) by sportsilliterate
- [Kentucky Cornfield](https://www.flickr.com/photos/mikevines/18372990406) by Michael Vines
- [New River Gorge Bridge](https://www.flickr.com/photos/ameadows/1874069551) by Anne Meadows
- [Coal train at Johnson City, Tennessee](https://www.flickr.com/photos/hdport/13020606833) by Hunter Desportes
- [A Kentucky Sunrise](https://www.flickr.com/photos/dalesbest/9555180380) by Dale
- [Shenandoah River State Park](https://www.flickr.com/photos/vastateparksstaff/15204099921) by Virginia State Parks
- [Anvil in October, Virginia](https://www.flickr.com/photos/vastateparksstaff/15350239747) by Virginia State Parks
- [Byer Covered Bridge, Ohio](https://www.flickr.com/photos/dok1/122530182) by Don O’Brien
- [Summer in the Blue Ridge](https://www.flickr.com/photos/dbnunley/11457883315) by Donnie Nunley
- [Smoky in the morning](https://www.flickr.com/photos/daveynin/15718906419) by daveynin
- [Seneca Rocks](https://www.flickr.com/photos/79666107@N00/5758932962) by Chris M Morris
- [Sheep at Wilderness Road](https://www.flickr.com/photos/vastateparksstaff/7047953945) by Virginia State Parks
- [Abandoned Appalachian Abode](https://www.flickr.com/photos/dok1/4583709501) by Don O’Brien
- [Pisgah Covered Bridge](https://www.flickr.com/photos/oldrebel/7338080156/) by Donald Lee Pardue
- [Cades Cove](https://www.flickr.com/photos/londonlooks/5681290389) by London looks
- [Cabin 7, Virginia](https://www.flickr.com/photos/vastateparksstaff/3836922936/) by Virginia State Parks
- [Blackwater River](https://www.flickr.com/photos/rjshade/5300703667) by Robbie Shade
- [Patriotic Appalachian Art](https://www.flickr.com/photos/dok1/4873875172) by Don O’Brien
- [Fall on the Blue Ridge Parkway](https://www.flickr.com/photos/abibhattachan/5111563217) by abi.bhattachan
- [Shenandoah](https://www.flickr.com/photos/groovysoup/5075507184) by Dave Newman
- [Fall in West Virginia](https://www.flickr.com/photos/mtnorton/10888748243) by Mike Norton
- [Stream in the Smoky Mountains](https://www.flickr.com/photos/plh9026/17321258030) by Phil Horton

The filters are inspired by the look of classic photo films.
