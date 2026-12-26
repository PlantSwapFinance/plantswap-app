# Contributing to the PlantSwap ecosystem 🌱

Thanks for taking the time to contribute !
You can start by reading our [Contribution guidelines](https://docs.plantswap.finance/code/contributing) first.

## Setup

Create a `.env.development.local` file at the root of the project. Add the following lines inside :

```
REACT_APP_CROWDIN_APIKEY = ""
REACT_APP_CROWDIN_PROJECTID = ""
```

You'll need this in order to get the i18n system to work. Contact a dev if you need these values.

Install the dependencies

```shell
yarn
yarn start
```

Don't forget to setup your IDE with `eslint` and `prettier`.

## Project structure

- **components** contains generic components used inside the application.
- **views** contains building blocks for each page. The entry point of a view is used as the root component of each route.
- **config** contains all the config files and ABIs.
- **state** contains the redux files for the global state of the app.
- **context** contains global contexts (separated from the redux store)
- **hooks** contains generic hooks.
- **utils** contains generic utilities functions.

## Tests

Run tests with `yarn test`. They run on [Bun](https://bun.sh), which has to be installed.

## 3D scenes

three.js is large (about 265 kB gzipped with react-three-fiber and drei), so it must never be part of a first load. Every scene goes through `src/components/Scene3D`:

```tsx
// MyThing.tsx: imported by the page. No three.js imports here.
import React, { lazy } from 'react'
import { Scene3DBoundary } from 'components/Scene3D'

const MyThingScene = lazy(() => import('./MyThingScene'))

const MyThing = () => (
  <Scene3DBoundary fallback={<img src="/images/my-thing.png" alt="My thing" />} style={{ width: 300, height: 200 }}>
    <MyThingScene />
  </Scene3DBoundary>
)
```

```tsx
// MyThingScene.tsx: the only file that imports three.js, @react-three/* and Scene3D.
import Scene3D from 'components/Scene3D/Scene3D'

const MyThingScene = () => (
  <Scene3D ariaLabel="My thing">
    <ambientLight />
    <Model />
  </Scene3D>
)

export default MyThingScene
```

`src/components/PLANT.tsx` and `src/components/PlantCoinScene.tsx` are the reference implementation.

- **Give the boundary a size.** The fallback and the canvas share that box, so swapping them never shifts the layout.
- **Always pass a fallback.** It is shown while the scene loads, and instead of the scene when the user turned "3D effects" off in Settings, the browser has no WebGL2 or asks to save data, the scene throws, the GL context is lost, or the frame rate stays under 20 fps.
- **Never create a `<Canvas>` yourself.** `<Scene3D>` caps the pixel ratio, stops rendering while off screen or in a background tab, and renders a single still frame under reduced motion.
- **Read `useScene3D()` inside the scene.** Skip `useFrame` animations when `reducedMotion` is true, and drop shadows, postprocessing and large particle counts when `quality` is `'lite'` (small screens, low-end devices, or a low frame rate).
- **Keep the content in the DOM.** `scripts/prerender.ts` does not run React, so crawlers and screen readers only get what is in the HTML. Use `decorative` instead of `ariaLabel` when the canvas only illustrates text that is already on the page.
- **Do not add `manualChunks` for three.js.** Vite already splits it out behind the lazy import. Forcing it into a named chunk makes every page preload it.

Models are `.glb` files in `public/`. Compress them before committing (`npx @gltf-transform/cli optimize in.glb out.glb`) and aim for under 150 kB each, 300 kB at most. Prefer procedural geometry for simple shapes.

## Localisation

_In order for the Crowdin API queries to work - you will need `REACT_APP_CROWDIN_APIKEY` & `REACT_APP_CROWDIN_PROJECTID` env variables set in your root `.env.development.local` file_

### Adding translations

A hook expose the function you need to translate content.

```
import useI18n from 'hooks/useI18n'

...
const TranslateString = useI18n()
...

TranslateString(id, 'fallback', data)
```

- **id** is the crowdin id of the string you want to translate.
- **fallback** is a string fallback used if the id cannot be found.
- **data** dynamic variables

#### Dynamic variables Example

If a Crowdin translation like this `You have %num% left in your wallet` - would look something like:

```
TranslateString(675, `You have ${plantBalance} left in your wallet`, { num: plantBalance })
```

## Issue reports

A bug is a _demonstrable problem_ that is caused by the code in the repository.
Good bug reports are extremely helpful - thank you!

Guidelines for bug reports:

1. **Use the GitHub issue search** &mdash; check if the issue has already been
   reported.

2. **Check if the issue has been fixed** &mdash; try to reproduce it using the
   latest `master` or development branch in the repository.

3. **Isolate the problem** &mdash; create a [reduced test
   case](http://css-tricks.com/reduced-test-cases/) and a live example.

4. **Add attachments**  &mdash; add photos or videos 

A good bug report shouldn't leave others needing to chase you up for more
information. Please try to be as detailed as possible in your report. What is
your environment? What steps will reproduce the issue? What browser(s) and OS
experience the problem? What would you expect to be the outcome? All these
details will help people to fix any potential bugs.

Template:
```
**Environment:**
Device and OS:
Browser:
Reproducibility rate:

**Steps to reproduce:** 
1. 
2. 
3.

**Expected result:**
```

A good bug report shouldn't leave others needing to chase you up for more.
