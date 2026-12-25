import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';
import { registerRootComponent } from 'expo';

// The graphics engine has to finish loading before the app starts in a browser.
LoadSkiaWeb({ locateFile: (file: string) => `/${file}` }).then(() => {
  registerRootComponent(require('./App').default);
});
