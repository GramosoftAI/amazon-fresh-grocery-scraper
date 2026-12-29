import { useEffect, useRef, useState } from "react";
import gcrawlLogo from "../assets/GcrawlAILogo.png";

const SITE = "https://gcrawlai.com";
const STARS_ENDPOINT = import.meta.env.DEV
  ? "/gc/api/v1/github-stars"
  : "https://gcrawlai.com/gc/api/v1/github-stars";

const PRODUCT_GROUPS = [
  {
    heading: "Core Features",
    items: [
      { title: "Search", desc: "Discover web content & details", href: `${SITE}/search` },
      { title: "Scrape", desc: "High-speed page scraper", href: `${SITE}/scrape` },
      { title: "Crawl", desc: "Automated stealth web crawling", href: `${SITE}/crawl` },
      { title: "Map", desc: "Generate interactive sitemaps", href: `${SITE}/map` },
      { title: "Batch", desc: "Parallel high-volume scraping", href: `${SITE}/batch` },
      { title: "Screenshot", desc: "Capture website screenshots", href: `${SITE}/screenshot` },
      { title: "Extractors", desc: "Zero-code web data extractors", href: `${SITE}/extractors` },
      { title: "Smart Answer", desc: "AI-powered structured JSON", href: `${SITE}/smart-answer` },
    ],
  },
  {
    heading: "Extractors",
    items: [
      { title: "Amazon Fresh", desc: "Grocery prices, stock & ratings", href: `${SITE}/extractors/amazon/fresh` },
      { title: "Amazon Product", desc: "Product listings, specs & reviews", href: `${SITE}/extractors/amazon/product` },
      { title: "Google Search", desc: "SERP rankings & AI Overviews", href: `${SITE}/extractors/google-search-extractor` },
      { title: "YouTube", desc: "Videos, channels & playlists", href: `${SITE}/extractors/youtube/search` },
      { title: "Google Flights", desc: "Real-time flight listings & fares", href: `${SITE}/extractors/google-flights-extractor` },
    ],
  },
];

const NAV_LINKS = [
  { label: "Playground", href: `${SITE}/playground`, key: "playground" },
  { label: "Extractors", href: `${SITE}/extractors`, key: "extractors" },
  { label: "Docs", href: `${SITE}/docs`, key: "docs" },
  { label: "Pricing", href: `${SITE}/pricing`, key: "pricing" },
  { label: "Blog", href: "https://blog.gcrawlai.com/", key: "blog" },
  { label: "Custom Request", href: `${SITE}/custom-request`, key: "custom-request" },
];

export default function GcrawlHeader() {
  const [productsOpen, setProductsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [stars, setStars] = useState<string>("24+");
  const productsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(STARS_ENDPOINT, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Failed");
        return res.json() as Promise<{ stars?: number; stargazers_count?: number }>;
      })
      .then((data) => {
        const count =
          typeof data?.stars === "number"
            ? data.stars
            : typeof data?.stargazers_count === "number"
              ? data.stargazers_count
              : null;
        if (typeof count === "number") {
          setStars(count >= 1000 ? `${(count / 1000).toFixed(1)}K+` : `${count}+`);
        }
      })
      .catch(() => {
        // Keep default fallback count when offline or unreachable
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (productsRef.current && !productsRef.current.contains(e.target as Node)) {
        setProductsOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProductsOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  return (
    <header className="gc-header">
      <div className="gc-header-inner">
        <a
          href={`${SITE}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="gc-brand-link"
          aria-label="GcrawlAI Home"
        >
          <img src={gcrawlLogo} alt="GcrawlAI" width={108} height={32} className="gc-logo-img" />
        </a>

        <nav className="gc-nav" aria-label="Primary navigation">
          <div
            ref={productsRef}
            className="gc-nav-dropdown"
            onMouseEnter={() => setProductsOpen(true)}
            onMouseLeave={() => setProductsOpen(false)}
          >
            <button
              type="button"
              className={`gc-nav-link gc-nav-trigger${productsOpen ? " active" : ""}`}
              aria-expanded={productsOpen}
              onClick={() => setProductsOpen((prev) => !prev)}
            >
              <span>Products</span>
              <svg
                className={`gc-chevron${productsOpen ? " open" : ""}`}
                viewBox="0 0 24 24"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {productsOpen && (
              <div className="gc-mega-menu">
                {PRODUCT_GROUPS.map((group) => (
                  <div key={group.heading} className="gc-mega-group">
                    <div className="gc-mega-heading">{group.heading}</div>
                    <div className="gc-mega-list">
                      {group.items.map((item) => (
                        <a
                          key={item.title}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="gc-mega-item"
                          onClick={() => setProductsOpen(false)}
                        >
                          <span className="gc-mega-title">{item.title}</span>
                          <span className="gc-mega-desc">{item.desc}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {NAV_LINKS.map((link) => (
            <a
              key={link.key}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`gc-nav-link${link.key === "extractors" ? " active" : ""}`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="gc-header-actions">
          <a
            href="https://github.com/GramosoftAI/GcrawlAI"
            target="_blank"
            rel="noopener noreferrer"
            className="gc-github-pill"
            aria-label={`GcrawlAI on GitHub (${stars} stars)`}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
            </svg>
            <span>{stars}</span>
          </a>

          <button
            type="button"
            className="gc-menu-btn"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="gc-mobile-drawer">
          <div className="gc-mobile-links">
            {NAV_LINKS.map((link) => (
              <a
                key={link.key}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`gc-mobile-link${link.key === "extractors" ? " active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </a>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
