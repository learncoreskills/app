# Third-party material

What the published site includes that the project did not write. Development tools (build, test, lint) are not
distributed and are not listed. Checked 2026-12-30.

## Fonts (served from the site itself)

| Font | Copyright | Licence |
|---|---|---|
| Nunito (`@fontsource/nunito`) | 2014 The Nunito Project Authors, https://github.com/googlefonts/nunito | [SIL OFL 1.1](https://openfontlicense.org) |
| Baloo 2 (`@fontsource/baloo-2`) | 2019 The Baloo 2 Project Authors, https://github.com/EkType/Baloo2 | [SIL OFL 1.1](https://openfontlicense.org) |

## Libraries

| Library | Licence |
|---|---|
| React, React DOM | MIT |
| React Router | MIT |
| react-markdown, remark-gfm | MIT |

Their dependencies are MIT, except `@ungap/structured-clone` (ISC). Full texts are in each package under
`node_modules/`.

## Images and sounds

No third-party image or sound file. Drawings and icons are the project's own (all rights reserved); sounds are
generated in the browser; emoji are drawn by the device's own font; speech uses the device's own voices.

## Services

Cloudflare Web Analytics loads its script from `static.cloudflareinsights.com` on adult-facing pages
([privacy policy](apps/web/src/content/legal/en/privacy.md)).

## Keeping this list right

Add a line here in the same pull request that adds a font, a library the site ships, an image or a sound.
