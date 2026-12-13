# DesignByAta · designbyata.com

The studio site ships as static HTML at the domain root. Use `python3 -m http.server 3000` from this directory and visit http://localhost:3000/. Use an HTTP server with byte-range support when testing seeking in the showroom film. No dependencies are required for the site build. The home page and the Miami project share a photographic panorama at `#walkthrough`. Both work without WebGL.

## Editing

- Edit page templates and route definitions in [studio/build.py](studio/build.py). Edit [studio/copy.txt](studio/copy.txt) for parallel text in English, Turkish, German, Spanish, French and Portuguese, in that order. Run `python3 studio/build.py` to regenerate all 36 pages, the English 404 and the sitemap. Keep the outputs in version control.
- The panorama and artwork are independent interpretations. Keep the developer disclaimer, the presentation package enquiry and its independent status together. See [research](docs/sources.md) and [asset credits](docs/assets.md).
- Only studio contact forms submit to FormSubmit. All demo forms run locally. Intercept the endpoint in tests. A package request starts at `/enquiry/?package` or its language equivalent. Email activation and inbox delivery are separate from browser validation.
- Shared layout is in `assets/css/system.css`. Navigation and form logic are in `assets/js/site.js`. The scene in `assets/js/sequence.js` uses the native 2116 × 743 composition and CSS alignment in the shared stylesheet. Changing these images requires registering the waterline and façade masks again. The older numbered frames and MP4s are retained for reference.
- The ten demo directories are independently editable. The newer sites share a few scripts, styles and fonts under `assets/`. Their paths, CNAME and DNS configuration must be preserved. GitHub Pages publishes the root of main. Review new versions on a separate branch before publishing.

## Interior panorama

- The 2172 × 724 salon is one wraparound image. A second copy of the decoded image keeps horizontal movement continuous. The portal in `assets/media/entry.webp` uses a matching cutout in `assets/css/system.css`. Re-register that polygon if you change the doorway.
- `assets/js/panorama.js` runs a 3.9 second approach when 44% of the scene comes into view. Scrolling remains native. The three viewing angles are fractions of one turn in `studio/build.py`. Check dragging across the join, vertical touch scrolling, the arrow keys, Home, expanded view and Escape. Reduced motion skips the approach and uses immediate changes of view.
- Read the project notice before sharing this independent study. The panorama is an artistic interpretation of a space, not a survey of any particular unit.

## Caliza Gallery

The fictional Miami gallery is a static site in `/demo-gallery/`. Use `?lang=es` for Spanish. The visit planner is a sample with no endpoint or data collection. Keep the two guides in sync with the exhibition. The portfolio links to it from all six Projects pages.

The viewing room reuses `assets/js/panorama.js`. For new art, update the normalized bounds in `demo-gallery/gallery.js`, the viewing angles in the HTML, and the entrance mask in `gallery.css`. Test tap versus drag, the artwork zoom and keyboard controls, the expanded room, and reduced motion.


## Portfolio

The Projects page supports `?work=property`, `art`, `leisure`, `retail` and `grooming`. The anchor `#selected` leads to the filters. On a round trip through a demo, `assets/js/demos.js` reads the referring studio URL to preserve the studio language and category. The filter is optional and all entries are visible without JavaScript.

| Demo | Languages | Checks when editing |
| --- | --- | --- |
| `/demo-icarus/` | EN, TR | Open each painting, try the optional score, read both booklets and follow the link to Odysseus. |
| `/demo-odysseus/` | EN, TR | Check the letters, image details, sound, localized PDF and link back to Icarus. |
| `/demo-residences/` | EN, TR, ES | Match seven homes to the façade, plans, areas, comparison and print view. Check the salon panorama and Miami visit times. |
| `/demo-atelier/` | EN, TR, ES | Try both metals and all three stones. Check ring size, engraving and the downloaded design card. Keep engraving out of the URL. |
| `/demo-sailing/` | EN, TR, ES | Match all three itineraries to the map, party size, picnic, estimate and printout. Test Miami sunset dates near both daylight saving changes. |

Add `?lang=tr` or `?lang=es` where supported. Shared language and animation handling is in `assets/js/editions.js`. The two reading editions use `assets/js/myths.js`. For all of them test keyboard use, reduced motion and a return to the originating Projects list. No unit, route, price, artwork or booking in these examples constitutes a live commercial offer.
