# DesignByAta · designbyata.com

The studio site ships as static HTML at the domain root. Use `python3 -m http.server 3000` from this directory and visit http://localhost:3000/. No dependencies are required for the site build. The home page and the Miami project share a photographic panorama at `#walkthrough`. Both work without WebGL.

## Editing

- Edit page templates and route definitions in [studio/build.py](studio/build.py). Edit [studio/copy.txt](studio/copy.txt) for parallel text in English, Turkish, German, Spanish, French and Portuguese, in that order. Run `python3 studio/build.py` to regenerate all 36 pages, the English 404 and the sitemap. Keep the outputs in version control.
- The panorama and artwork are independent interpretations. Keep the developer disclaimer, the presentation package enquiry and its independent status together. See [research](docs/sources.md) and [asset credits](docs/assets.md).
- Only studio contact forms submit to FormSubmit. All demo forms run locally. Intercept the endpoint in tests. A package request starts at `/enquiry/?package` or its language equivalent. Email activation and inbox delivery are separate from browser validation.
- Shared layout is in `assets/css/system.css`. Navigation and form logic are in `assets/js/site.js`. The scene in `assets/js/sequence.js` uses the native 2116 × 743 composition and CSS alignment in the shared stylesheet. Changing these images requires registering the waterline and façade masks again. The older numbered frames and MP4s are retained for reference.
- The nine demo directories are independently editable. The newer sites share a few scripts, styles and fonts under `assets/`. Their paths, CNAME and DNS configuration must be preserved. GitHub Pages publishes the root of main. Review new versions on a separate branch before publishing.

## Scene motion

- `assets/js/surface.js` maps a cropped photograph to the original scene. Both the water planes and the Roma headlamps use this mapping. Keep the overlay inside the same moving frame as its source. The studio and the two coastal demos use `assets/js/sequence.js` and `assets/js/tide.js` respectively to pause the effect when it leaves the viewport.
- `demo-dealership/film.js` advances six exposures on a shared clock. The light on the first car belongs to the original photograph. The page makes no video request. Test the full cycle, including a late-loading second photograph, the mobile navigation, a background tab, and reduced motion.
- `demo-atelier/limestone.js` runs a three-stone editorial sequence. Its colour and position data are local to each photograph. Changing the featured view must leave the visitor’s design and engraving untouched.
- Test with and without reduced motion, including a change of preference while a scene is playing. Use a local HTTP origin for image sampling and keep the image files on that origin.

## Panorama tours

The studio home and Aston pages open on the original salon. Its four extra rooms are the gallery, cinema, spa and pool. Nácar opens on its own salon with a bedroom, bath, terrace and garden. Nella starts at the helm and also offers the bow, saloon and cabin.

- Keep the first view in the page HTML. In the studio, edit it in `studio/build.py`. The approach in `assets/js/panorama.js` lasts 3.9 seconds once 44% of the scene is visible. Scrolling stays native. Reduced motion skips the entrance and dissolves.
- `assets/js/places.js` defines the labels, accessible descriptions, starting angles and file names. The small previews in `assets/rooms/` use the suffix `-sm.webp`. Select a destination to load the full image. The current view stays in place until the replacement decodes. Each scene wraps horizontally with two copies of one photograph.
- Place the left and right edges of each panorama on the same sightline. Register reflections in `assets/css/places.css` and the spa water in `panorama.js` against the full image, before cropping. The doorway in `assets/media/entry.webp` has a matching polygon in `assets/css/system.css`.
- Check the seam, touch scrolling, expanded view and Escape. On the destination strip, arrows, Home and End move focus. Enter or Space opens a scene. On the photograph, arrows turn the view and Home returns to the first room. Keep the independent concept label visible, including in expanded view.
- To test interrupted connections, block the first panorama request. The cover should retain its proportions and show a localized reload button. Restore the connection and retry. If a later destination fails, the last working view should remain interactive.

## Caliza Gallery

The fictional Miami gallery is a static site in `/demo-gallery/`. Use `?lang=es` for Spanish. The visit planner is a sample with no endpoint or data collection. Keep the two guides in sync with the exhibition. The portfolio links to it from all six Projects pages.

The viewing room reuses `assets/js/panorama.js`. For new art, update the normalized bounds in `demo-gallery/gallery.js`, the viewing angles in the HTML, and the entrance mask in `gallery.css`. Test tap versus drag, the artwork zoom and keyboard controls, the expanded room, and reduced motion.


## Portfolio

The Projects page supports `?work=property`, `art`, `leisure`, `retail` and `grooming`. The anchor `#selected` leads to the filters. On a round trip through a demo, `assets/js/demos.js` reads the referring studio URL to preserve the studio language and category. The filter is optional and all entries are visible without JavaScript.

| Demo | Languages | Checks when editing |
| --- | --- | --- |
| `/demo-astra/` | TR, EN | Run `python3 studio/astra.py` for its five documents. Check the opening, architecture stages, English and Turkish brochures, and the return link. English uses `?lang=en`. |
| `/demo-residences/` | EN, TR, ES | Match seven homes to the façade, plans, areas, comparison and print view. Check the five panoramas and Miami visit times. |
| `/demo-atelier/` | EN, TR, ES | Try both metals and all three stones. Check ring size, engraving and the downloaded design card. Keep engraving out of the URL. |
| `/demo-sailing/` | EN, TR, ES | Match all three itineraries to the map, party size, picnic, estimate and printout. Test all four views and Miami sunsets near both daylight saving changes. |
| `/demo-gallery/` | EN, ES | Enter the room, inspect the artworks and return to the same place. |
| `/demo-dealership/` | EN | Match the six featured cars to their records. Test saving, sharing, local visits and the nine-car inventory. |
| `/demo-restaurant/` | EN | Check dish selection, totals, closed days and the table preview. |
| `/demo-barbershop/` | EN | Choose a service, a barber and the last available start time. |
| `/demo-seven-barbershop/` | ES, EN | Switch service groups and language. Check the salon photographs and local appointment preview. |

Add `?lang=tr` or `?lang=es` where supported. The three trilingual demos share `assets/js/editions.js`. The restaurant and both barbershops share photo motion in `assets/css/shops.css` and `assets/js/demos.js`. For all of them test keyboard use, reduced motion and a return to the originating Projects list. No unit, route, price, artwork or booking in these examples constitutes a live commercial offer.
