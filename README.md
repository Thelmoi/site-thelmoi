# thelmoi.com

Site personnel statique, hébergé sur Cloudflare Pages.

## Pages

- `/` — Journal
- `/studio` — Studio
- `/challenges` — Challenges
- `/bio` — Bio

## Développement local

```bash
npx wrangler pages dev . --port 8788
```

Ouvrir [http://127.0.0.1:8788](http://127.0.0.1:8788).

L’API YouTube est disponible sur `/api/videos` (cache 1 h).

## Contenu à remplacer facilement

- Instagram : fichiers WebP dans `images/ig/`
- TikTok : fichiers WebP dans `images/tk/`
