# Robert Arowojolu · Engineering Portfolio

Live at **https://rdarow.github.io**

| File | What it is |
|---|---|
| `portfolio.json` | **All the content.** This is the only file you normally edit. |
| `images/` | Photos, CAD renders, FEA plots. |
| `index.html`, `app.js`, `styles.css` | The website. |
| `rpn/` | The RPN Tracker app, at https://rdarow.github.io/rpn/ |
| `print.html` | Printable version (Letter-size drawing sheets → Save as PDF). |

## Update it from your browser (no install)

1. Go to https://github.com/rdarow/rdarow.github.io and click `portfolio.json`.
2. Click the pencil icon ✎, make your change, then **Commit changes**.
3. The site updates in about a minute.

Change the `"updated"` date at the top when you make edits; it shows in the footer and on printouts.

## Add a photo to a project

1. In the repo, open the `images` folder → **Add file → Upload files** → drop in the image (JPG/PNG, ideally under 1 MB) → Commit.
2. In `portfolio.json`, find the project and fill in its `images` list:

```json
"images": [
  { "src": "images/vawt-rotor.png", "caption": "QBlade model of the 3-blade H-rotor" },
  { "src": "images/vawt-prototype.jpg", "caption": "Scaled prototype before wind-tunnel test" }
]
```

The first image shows on the project card. The rest show when someone opens the details.

## Add a project

Copy an existing project block (from `{` to `},`), paste it where you want it in the list, and change the fields:

- `id`: short unique name, no spaces (e.g. `"p-robot-arm"`)
- `kind`: `"d"` Design & Analysis, `"m"` Manufacturing & Quality, `"s"` Software
- `status`: `"wip"` in progress or `"done"` complete
- `approach`, `results`, `tools`: lists of strings in `[ "...", "..." ]`
- `links`: `[ { "label": "GitHub", "url": "https://..." } ]`

Order in the file = order on the site. Drawing numbers (RA-D01…) are assigned automatically.

## Edit your story (About me)

Everything in the About section lives under `"about"` in `portfolio.json`:

- `story`: your paragraphs, in order. The first one shows larger. To add one, put a comma after the last paragraph and add a new one in "double quotes".
- `facts`: the small table on the right, as `{ "k": "Label", "v": "Value" }` pairs.
- `interests`: the tags under "Outside the shop".
- `principles`: the numbered "General notes · How I work" list.

Your slogan is `"slogan"` inside `"profile"`, one line per item. The last word of each line is highlighted.

To write it directly: open `portfolio.json` on GitHub, click the pencil ✎, edit the text between the quotes, then **Commit changes**. The site updates in about a minute.

## Add your photo, résumé and result numbers

- Portrait: upload it to `images/`, then set `"photo": "images/your-photo.jpg"` inside `"profile"`.
- Résumé button: upload a PDF, then add `"resume": "resume.pdf"` inside `"profile"`. Anyone can open it, so leave your phone number and address off.
- Story photos: add `{ "src": "images/x.jpg", "caption": "..." }` to `"photos"` inside `"about"`.
- Pull quote in your story: start a paragraph with `> `.
- Big numbers: a project can have `"metrics": [ { "n": "25", "l": "test inputs run" } ]`, and a job can have `"metric": { "n": "~300", "l": "..." }`.

## Choose the featured project

The large panel at the top of Projects shows the project named in `"featured"` near the top of `portfolio.json`:

```json
"featured": "p-me410",
```

Change it to any project's `id`. Each project also has its own page at `https://rdarow.github.io/#/p/<id>`, so you can send a recruiter straight to one.

## Add a certification

Add to `"certs"`: `name`, `issuer`, `date`, `credentialId`, `url` (verification link, must start with `https://`), `code` (2–4 letters for the badge).

## Tips

- JSON is strict: every item except the last in a list needs a comma, and text goes in "double quotes". If the site shows "Couldn't load portfolio.json", a comma or quote is off. Paste the file into https://jsonlint.com to find it.
- To preview on your Mac before pushing: `cd` into this folder, run `python3 -m http.server 8000`, open http://localhost:8000.
