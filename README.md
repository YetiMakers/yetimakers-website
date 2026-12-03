# YetiMakers website and demo sites

Plain HTML and CSS with no build step, so they're fast and free to host on GitHub Pages.

| Page | Path |
|---|---|
| YetiMakers main site | `/` (`index.html`) |
| Demo: restaurant (Saffron Table) | `/demos/restaurant/` |
| Demo: clinic (Greenleaf Family Clinic) | `/demos/clinic/` |
| Demo: shop (Hearth & Thread) | `/demos/shop/` |

## Common edits

- **Contact details:** set `email`, `phone` and `whatsapp` at the top of `assets/site.js`. The contact section and form use them automatically.
- **Package prices:** in `index.html`, search for `data-price` and replace the "Free quote" placeholders once prices are confirmed.
- **Demo content:** each demo is a single `index.html` with its styles inside, so it can be copied as a starting point for a client site.

## Publish on GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings → Pages**, choose **Deploy from a branch**, then select `main` and `/ (root)`.
3. The site appears at `https://<username>.github.io/<repository>/` within a minute or two.

## Preview locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```
