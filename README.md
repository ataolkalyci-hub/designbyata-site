# DesignByAta — designbyata.com

Static one-page site. No build step.

## Edit content
Open `content.js` — every headline, paragraph, service, project and link lives there. Save, re-upload the folder to Netlify, done.

## Deploy (Netlify Drop)
1. netlify.com → log in → Sites → "Want to deploy a new site without connecting to Git? Drag and drop your site output folder here."
2. Drag this whole folder (the one containing index.html) onto the drop area.
3. Site settings → Change site name → `designbyata` (gives designbyata.netlify.app).
4. Domain management → Add custom domain → www.designbyata.com (Netlify also adds designbyata.com).

## DNS (Namecheap — Şarlo handles)
- A Record, host @, value 75.2.60.5
- CNAME, host www, value designbyata.netlify.app
- Delete the default URL Redirect (@) and the parking CNAME (www → parkingpage.namecheap.com). Keep MX/TXT untouched.
