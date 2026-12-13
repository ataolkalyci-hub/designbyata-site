# DesignByAta · designbyata.com

The studio site ships as static HTML at the domain root. Use `python3 -m http.server 3000` from this directory and visit http://localhost:3000/. No dependencies are required for the site build. The 3D interior requests Three.js r170 from jsDelivr when selected.

## Editing

- Edit page templates and route definitions in [studio/build.py](studio/build.py). Edit [studio/copy.txt](studio/copy.txt) for parallel text in English, Turkish, German, Spanish, French and Portuguese, in that order. Run `python3 studio/build.py` to regenerate all 36 pages, the English 404 and the sitemap. Keep the outputs in version control.
- The model and artwork are independent interpretations. Keep the developer disclaimer, the presentation package enquiry and its independent status together. See [research](docs/sources.md) and [asset credits](docs/assets.md).
- The contact forms submit to FormSubmit. Intercept the endpoint in tests. A package request starts at `/enquiry/?package` or its language equivalent. Email activation and inbox delivery are separate from browser validation.
- Shared layout is in `assets/css/system.css`. Navigation and form logic are in `assets/js/site.js`. The scene in `assets/js/sequence.js` uses the native 2116 × 743 composition and CSS alignment in the shared stylesheet. Changing these images requires registering the waterline and façade masks again. The older numbered frames and MP4s are retained for reference.
- All four demo directories are independent historic sites with their own content and assets. Their paths, CNAME and DNS configuration must be preserved. GitHub Pages publishes the root of main. Review new versions on a separate branch before publishing.
