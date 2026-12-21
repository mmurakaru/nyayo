# Releases

Use `pnpm exec changeset` to describe a change and select the affected packages.
Packages have independent versions.
Run `pnpm exec changeset version` on a release branch, then run `pnpm install` and `pnpm check`.
Review the package versions, changelogs and lockfile before merging.

Run **npm release** from `main` to build and test the archives.
Download the `npm-packages` artifact to inspect them.
Publishing is off by default.

Configure [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/) for each package with the GitHub repository `mmurakaru/nyayo` and workflow `release.yml`.
For a new package without a trusted publisher, publish the tested archive from an authenticated account with `npm publish ./package.tgz --access public --ignore-scripts`.
Publish dependencies first.

Select **Publish unpublished versions to npm** to release packages.
The workflow skips versions already on npm.
