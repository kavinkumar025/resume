# Portfolio performance analysis

Measured locally on 9 December 2026 with the Angular production build and Lighthouse 12.8.2. The Lighthouse run used Chrome's mobile throttling against a local, **uncompressed** Python static server; it is a lab check, not a production Core Web Vitals field measurement.

| Metric | Before | After |
| --- | ---: | ---: |
| Initial JavaScript and CSS, raw | 649.87 kB | 472.89 kB |
| Initial estimated transfer | 169.53 kB | 114.92 kB |
| Total layout shift in local Lighthouse runs | 0.267 during investigation | 0.001 in the latest run |

The initial transfer estimate fell by 32%. The latest local audit scored 54 performance, 100 accessibility, 100 best practices, and 100 SEO. It measured FCP 7.1 s, LCP 7.4 s, TBT 280 ms, and CLS 0.001. Those loading times remain high in this deliberately throttled, uncompressed local setup. Check deployed field LCP and INP before claiming a Core Web Vitals pass.

## Root causes and changes

- GSAP and ScrollTrigger were loaded by several eagerly created page components. Removed those imports and the unused packages; Anime.js now loads only after the first scroll and drives directional, reversible section transitions.
- The unused Angular animations module and template driven forms module added significant initial code. Removed both; the reactive contact form remains.
- Google Fonts were requested twice. Removed the SCSS import and reduced the requested weights. The remaining font request uses `display=optional` so slow font delivery does not delay visible text.
- Font Awesome's remote stylesheet blocked rendering in the first audit. It now loads through a stylesheet preload with a no script fallback. The CSS theme script remains synchronous to prevent a light/dark flash.
- The hero glow's percentage based placement caused a 0.267 layout shift in the mobile trace. Its placement is now stable, and the large background orbs no longer animate continuously.
- The custom cursor previously ran a perpetual animation frame loop, and progress updated on every scroll event. Both now schedule work only when needed. Hero pointer motion and the WebGL animation loop run outside Angular change detection.
- The themed portrait is a 26.5 kB WebP with explicit dimensions, high fetch priority, and a preload. Its JPEG counterpart is used for social previews. Other content images remain lazy loaded.
- Three.js is a separate chunk, loaded after page load and idle time on hover-capable larger screens with motion and data saving preferences respected. Its rings render only while the portrait is hovered, stop when offscreen or hidden, and dispose GPU resources on teardown.

The main remaining structural cost is client side rendering of the entire Angular page. A future static prerender or server rendered migration would be the next large LCP improvement; it requires validating the current static routes and deployment setup. Production CDN compression, caching, and real user data should be measured separately from this local server.
