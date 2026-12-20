# Haftsoo

A static Persian-language (RTL) website for Haftsoo, an educational platform for courses and digital books. Its tagline means "Learning, as sweet as a game".

## Project structure

```
general/            Homepage and general pages (index, about, contact, terms)
courses/            Course listing and product detail pages
content/products/   Product data (JSON) used to generate detail pages
assets/             CSS, JavaScript, images (logo, favicon)
tools/              Python build scripts for generated pages
Dockerfile          nginx image that serves the site
docker-compose.yml  web (nginx, localhost:8080) + caddy (HTTPS on 80/443)
Caddyfile           HTTPS for haftsoo.com; redirects www and HTTP
nginx.conf          Routing (serves general/index.html at /)
```

## Running locally

With Docker:

```sh
docker compose up --build web
```

Then open http://localhost:8080. In production, Caddy serves the site at https://haftsoo.com with an automatic Let's Encrypt certificate. `www` and plain HTTP redirect there.

## Product pages

Product detail pages such as `courses/ai-roadmap.html` are generated from JSON files in `content/products/`. Edit the JSON, then rebuild:

```sh
python3 tools/build_products.py              # build all products
python3 tools/build_products.py ai-roadmap   # build one product
```

The build uses only the Python standard library. Optional fields (price, cover image, purchase link, and others) are documented at the top of `tools/build_products.py`. Fields that are left out are not rendered.

The header and footer of generated pages come from `tools/site_shell.py`. If you change the navigation in the hand-written pages (`courses/index.html`, `general/*.html`), make the same change there.

## License

Copyright (c) 2026 Haftsoo. All rights reserved. See [LICENSE](LICENSE).
