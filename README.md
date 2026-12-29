# Pedro Domínguez’s portfolio

Personal website built with [Astro](https://astro.build) and TypeScript. It is published as static files.

## Getting started

You need Node 24 and pnpm 11.

```bash
pnpm install
pnpm dev
```

The site runs at `http://localhost:4321`.

## Commands

| Command      | What it does                                                         |
| ------------ | -------------------------------------------------------------------- |
| `pnpm dev`   | Starts the site and reloads it when you save                         |
| `pnpm check` | Runs everything: formatting, layer rules, types, tests and the build |
| `pnpm test`  | Runs only the tests                                                  |
| `pnpm build` | Builds the site into `dist/`                                         |

## Layers

```text
src/
├─ domain/          Project, job and profile, with their rules. Imports nothing.
├─ application/     Use cases and ports (the interfaces they need).
├─ infrastructure/  Reads content/ with Astro and converts it to the domain.
├─ composition/     Connects each port to its implementation.
├─ presentation/    Home, project page, contact, motion and shared components.
└─ pages/           Routes.
```

Dependencies always point towards `domain`. What each layer may import is defined in
[`eslint/layers.js`](eslint/layers.js). If a layer imports something it must not, `pnpm lint` fails.

Use `@/layer/file` to import from another layer, and `./file` inside the same folder.

## Adding a project

You don’t need to touch the code. Each folder in `content/projects/` is a project, with its place on the
home page and its own page.

1. Create `content/projects/my-project/`. The folder name becomes its address: `/projects/my-project/`.
   Use lowercase letters, numbers and hyphens.
2. Add the main screenshot, for example `cover.webp`. PNG and JPG also work.
3. Create `project.yaml` in the same folder:

```yaml
order: 25
name: My project
tagline: What it does, in one sentence.
summary: One or two more sentences.
technologies: [TypeScript, PostgreSQL]
cover:
  file: ./cover.webp
  alt: What the screenshot shows
sections:
  - title: What it solves
    body: The problem and who has it.
  - title: How it’s built
    body: The decisions I made.
gallery:
  - file: ./settings.webp
    alt: What the screenshot shows
    caption: The caption below it
code:
  language: typescript
  source: |-
    const hello = 'world';
links:
  - label: Code on GitHub
    url: https://github.com/user/my-project
```

`order` is the position in the list. The numbers go up in tens, so there is room to add a project in
between. `gallery`, `code` and `links` are optional.

To remove a project, delete its folder. To move it, change `order`.

## The rest of the content

- **Jobs:** one file per job in `content/jobs/`. They are sorted from newest to oldest.
- **Introduction, skills, education, email and social links:** in `content/profile.yaml`.
- **Resume:** the PDF is in `public/curriculum/`. To update it, replace the file and keep the name. If the
  name changes, update `resume` in `content/profile.yaml`.
- **WhatsApp:** `whatsapp`, under `contact`, in `content/profile.yaml`. It needs the country code.
- **Site icon:** `favicon.svg`, `favicon.ico` and `apple-touch-icon.png`, in `public/`.
- **Link preview of the home page:** `share.jpg`, in `public/`, 1200 × 630. It shows the name, the role and
  the introduction, so replace it when they change.
- **Placeholder images:** add `provisional: true` to `cover`, and remove it when you add the real
  screenshot.

When you replace an image, give the new one a different name. On `localhost` the browser keeps showing the
old one if the name is the same. This does not happen on the published site.

If a value or an image is missing, or a link is wrong, the build fails and the error names the file. A test
also checks that the code never mentions a specific project or job.

## Link previews

LinkedIn, WhatsApp and X show an image, a title and a description when someone shares a link. The tags are in
[`SharePreview.astro`](src/presentation/components/SharePreview.astro), and their addresses come from `site`
and `base` in `astro.config.ts`.

- The home page uses `public/share.jpg`.
- Each project uses its cover. The build turns it into a 1200 × 630 JPG, because LinkedIn does not list WebP
  among its formats. [`framed-image-service.ts`](src/infrastructure/images/framed-image-service.ts) draws it.
- The 404 page has no preview: `shareable={false}` removes it.

LinkedIn keeps the old preview for a while. To refresh it, open the address in the
[Post Inspector](https://www.linkedin.com/post-inspector/).

## Motion

The site is built still and complete. Motion is added on top with two classes on `<html>`:

- `moving`: the particles move and the pause button appears.
- `journey`: the laptop journey, only on the home page.

Neither is added when the system asks for reduced motion or data saving. The journey is also skipped when
the content does not fit in the window.

| Folder in `src/presentation/` | What it contains                                         |
| ----------------------------- | -------------------------------------------------------- |
| `motion/`                     | Camera, frames, particles and math. Imports nothing.     |
| `journey/`                    | One scene per section of the home page                   |
| `viewer/`                     | The project view opened from the list, and its animation |
| `backdrop/`                   | The particle background and its pause button             |

The laptop frames are in `public/scene/`. They don’t depend on the content: the length of the journey comes
from the number of projects and jobs.

### One gesture, one section

One scroll gesture moves to the next section with the full animation, except in the project list and the
project view. Each scene declares its stops in `rests()`, and `SectionScroll` does the rest. Remove the line
that creates it in [`start-journey.ts`](src/presentation/journey/start-journey.ts) to get normal scrolling
back.

## Deployment

The site is published at `https://wachu985.hopto.org` with GitHub Pages. Every push to `main` runs all the
checks and, if they pass, publishes the site. The workflow is in
[`deploy.yml`](.github/workflows/deploy.yml). If a check fails, the previous version stays online.

The domain is set in the repository, under **Settings → Pages → Custom domain**, and in `site` in
`astro.config.ts`. Without a custom domain, GitHub serves the site from a folder with the name of the
repository: add `base: '/repository-name'` to `astro.config.ts`.

Internal links and files from `public/` get that folder from
[`routes.ts`](src/presentation/format/routes.ts).

## Contact form

The form opens the visitor’s email app with the message already written. To use a mail service instead, add
another implementation of the `Mailbox` port in `src/infrastructure/mail/` and connect it in
[`src/composition/contact.ts`](src/composition/contact.ts). The form itself does not change.

## License

The typeface is [Geist](https://github.com/vercel/geist-font), under the
[SIL OFL 1.1](src/presentation/fonts/LICENSE) license.
