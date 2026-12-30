# Karan Panday — Portfolio

A React and TypeScript portfolio for Karan Panday, a BCA student, web developer, and UI/UX designer. The existing visual design, GSAP/ScrollTrigger motion, Lenis scrolling, interactive identity card, and administration studio are preserved.

Website: <https://www.karanpanday.com.np>  
GitHub: <https://github.com/karan-panday>  
LinkedIn: <https://www.linkedin.com/in/karan-panday-334562432/>  
Figma: <https://www.figma.com/design/CIw9vAsVboBD9N0mrNuctI/lab?node-id=0-1&p=f&t=9Bh5B9EO1XUXpESo-0>

## Run locally

```sh
npm install
npm run dev
```

Open <http://localhost:5173>. The Express server provides the website, API, image uploads, and admin studio on the same origin. Do not start Vite separately when testing API-backed features.

## Admin studio

Open `/admin`. On a newly created local database, the initial username and password are `admin`; set `INITIAL_ADMIN_PASSWORD` before the database is first created to use a different initial password. Change the password before publishing. Passwords are hashed, sessions are stored server-side, and content updates are protected by CSRF checks.

The studio edits profile and social links, identity card, education, technologies and design tools, skills, projects, page copy, and contact form messages. Contact submissions are stored in the inbox; email delivery is not configured.

## Content and assets

The initial portfolio content is in `shared/content.json`. Existing saved content in `data/portfolio.sqlite` takes precedence over that seed; updating the seed does not overwrite the database. Back up `DATA_DIR` before editing or migrating production content.

Project descriptions only use details supplied by Karan. Unknown dates, project technologies, and repository links are omitted. No project screenshots were available in the repository, so the public project cards and detail pages do not present template artwork as project previews. The current profile portrait assets are template images and should be replaced with Karan's own photos before publication.

## Checks

```sh
npm run typecheck
npm test
npm run build
npm run test:browser
```

`npm start` runs the Express application in production mode. Use Node.js 20+ and a host with a persistent writable volume for `DATA_DIR`; SQLite and uploaded images are stored there. Static-only hosting can serve the portfolio but cannot provide the admin API, uploads, or message inbox.

The project has no checked-in Vercel project/domain binding. `vercel.json` contains only client-side route rewrites for project details and the admin route; it does not create a Vercel project or assign a domain. Preserve the existing `www.karanpanday.com.np` assignment in the Vercel dashboard. The dashboard configuration and production environment variables could not be verified from this checkout, and no deployment or DNS changes were made.

## Accessibility and motion

GSAP drives the existing entrance, scroll, and route animations; Lenis is connected to the same ticker. Native touch scrolling and `prefers-reduced-motion` support remain enabled. Dialogs use native `dialog` elements, and the navigation, project filters, forms, and studio support keyboard interaction.
