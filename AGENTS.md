# Architecture rules

- Keep the share image in a CDN asset pointer and synchronize its absolute URL and dimensions across the static head, product page, and share-product function so crawlers and browsers request the same media.
- Generate product share links with the published store origin rather than the preview origin so recipients always reach the public store.
