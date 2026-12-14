# inner lattice

Personal site for publishing markdown content about consciousness and cosmology.

## Posting Workflow

1. Create a new markdown file in `src/content/posts/`
2. Add frontmatter at the top of the file
3. Commit and push to trigger auto-deploy

### Frontmatter Schema

```yaml
---
title: "Your Post Title"                # required
description: "Embed summary"            # optional; defaults to the first body paragraph
date: 2026-01-16T20:10:00-05:00         # required; full timestamp with offset, shown as a date only
updated: 2026-02-01T09:00:00-05:00      # optional; set after a real revision, never shown
version: "0.1.0"                        # optional; quoted, major.minor.patch, sets the growth stage
tags: ["consciousness"]                 # optional, defaults to ["note"]
---
```

When you revise a post, raise `version` and set `updated` to the time of the revision. Keep version numbers out of titles and body text. The updated time is never shown to readers; it goes to the sitemap's `lastmod`, the `article:modified_time` tag, and the `dateModified` field of the structured data, which search engines read.

### Versions and growth stages

A post's version says how established it is, and readers see it as a growth stage, a small 3D plant that rests in grey at the right of post lists and takes its colour on hover:

| Version | Stage | Reads as |
| --- | --- | --- |
| `0.0.x` | sprout | early notes, still changing |
| `0.x.y` | sapling | taking shape |
| `x.y.z` | evergreen | established, kept up to date |

Raise the patch for small revisions, the minor as the piece takes shape, and the major once it is established. Within a stage the plant grows with the number that set it, so a `0.0.12` sprout is taller than a `0.0.1`. Hovering or focusing the plant shows its stage, version, and meaning. Posts without a version show no plant, and planned parts of a series show a seed, with no tooltip.

The plants are drawn with WebGL2 (`src/lib/growth-figures.js`); where that is unavailable, a flat shape in the stage's colour stands in. The stage rules and colours are in `src/lib/growth.ts`, and the mark itself is `src/components/GrowthGem.astro`.

### Series

A series lives in `src/content/series/<slug>.yaml` and lists its parts in reading order. A part is either `post: <slug>` or `planned: <working title>`. Planned parts appear as forthcoming on each post in the series and on `/series/<slug>`. To publish one, write the post and replace its `planned:` line with `post: <slug>` in the same position; the earlier parts gain a "next" link on the next build.

```yaml
title: universal interactive software
description: One or two sentences for the series page.
parts:
  - post: universal-theory-of-interactive-software
  - planned: Interface theory
```

### Example Post

```markdown
---
title: "On the Nature of Awareness"
date: 2026-01-18T14:30:00-05:00
tags: ["consciousness", "phenomenology"]
---

Your content here. Standard markdown supported.

## Subheadings work

- Lists work
- Links work

> Blockquotes work too
```

## Local Development

```bash
npm install
npm run dev      # Start dev server at localhost:4321
npm run build    # Build for production
npm run preview  # Preview production build
```

Design prototypes live under `/lab/` while the dev server runs, for example `/lab/growth-gems`. The production build leaves them out.

## Deployment

Configured for Coolify auto-deploy on git push to main.

URLs have no trailing slash. Pages still build to `slug/index.html`, and each page names its slashless URL as canonical.

The RSS feed is at `/rss.xml`. Every page links to it from `<head>` for feed readers and from the footer for people. Each item carries the post's description and its full text. Feed readers cannot show Mermaid or inline SVG diagrams, so the feed replaces each one with a link to its section of the essay, and math keeps only its MathML (see `src/lib/feedContent.mjs`).
