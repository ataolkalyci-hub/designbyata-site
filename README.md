# DesignByAta · designbyata.com

Static architectural presentation studio. English pages live at the root, with matching Turkish pages under `tr/`. Edit each HTML file directly. The section IDs match across locales. Keep the independence notices in both the project invitation and footer. Research and image credits are in [docs/sources.md](docs/sources.md) and [docs/assets.md](docs/assets.md).

## Preview

Run `python3 -m http.server 3000` in this folder and visit `http://localhost:3000/`. No install or build step is required. The server provided by Python uses its default error pages. GitHub Pages uses the root 404.html for missing URLs. The ordinary pages also have relative links to explicit index files for offline reading.

## Maintenance

- Shared CSS and static fallbacks live under assets/css. Shared navigation and enquiry logic live in assets/js/site.js. All pages use sequence.js for ambient motion. The project tour uses walkthrough.js.
- The project hero uses sail-desktop.mp4 or sail-mobile.mp4 with sail.webp as the poster. The old rise frames are archived and no longer requested. Motion follows the document clock and pauses offscreen or when the tab is hidden. With reduced motion the poster stays visible and the film is never requested on load. If the interior changes, regenerate the three viewpoint images from the same scene.
- The enquiry form makes a real request to FormSubmit when submitted. Use request interception in tests. Activation and email delivery require independent verification by the account holder.
- GitHub Pages serves the root of main. A push to main can publish the website. Keep CNAME, the existing DNS configuration and all legacy demos intact. The older root content.js, styles.css, script.js, fonts and images remain available to the old work. The new pages load assets only from the new assets directory and the pinned Three.js module on jsDelivr.
