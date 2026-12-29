const SITE = "https://gcrawlai.com";

const FOOTER_COLUMNS = [
  {
    heading: "Products",
    links: [
      { label: "Scrape API", href: `${SITE}/scrape` },
      { label: "Crawl API", href: `${SITE}/crawl` },
      { label: "Map API", href: `${SITE}/map` },
      { label: "Batch API", href: `${SITE}/batch` },
      { label: "Screenshot API", href: `${SITE}/screenshot` },
      { label: "Search API", href: `${SITE}/search` },
      { label: "Offline Bundle (ZIP)", href: `${SITE}/offlinebundle` },
      { label: "Extractors", href: `${SITE}/extractors` },
      { label: "Flight Price Intelligence", href: `${SITE}/flight-price-intelligence` },
      { label: "Interactive Playground", href: `${SITE}/playground` },
      { label: "API Documentation", href: `${SITE}/docs` },
      { label: "Pricing Plans", href: `${SITE}/pricing` },
      { label: "Product Changelog", href: `${SITE}/changelog` },
    ],
  },
  {
    heading: "Tools",
    links: [
      { label: "Free Proxy List", href: `${SITE}/free-proxy-list` },
      { label: "Domain Checker", href: `${SITE}/domain-checker` },
      { label: "UULE Generator", href: `${SITE}/uule-generator` },
    ],
  },
  {
    heading: "Use Cases",
    links: [
      { label: "AI Training Data & RAG", href: `${SITE}/usecase/ai-training` },
      { label: "Deep Research for AI Agents", href: `${SITE}/usecase/deep-research` },
      { label: "Lead Enrichment", href: `${SITE}/usecase/lead-enrichment` },
      { label: "Customer Onboarding Automation", href: `${SITE}/usecase/onboarding` },
      { label: "Smarter AI Chat", href: `${SITE}/usecase/smarterai-chat` },
    ],
  },
  {
    heading: "Compare & Alternatives",
    links: [
      { label: "GcrawlAI vs Firecrawl", href: `${SITE}/compare/gcrawlai-vs-firecrawl` },
      { label: "GcrawlAI vs ScrapingBee", href: `${SITE}/compare/gcrawlai-vs-scrapingbee` },
      { label: "GcrawlAI vs ScrapFly", href: `${SITE}/compare/gcrawlai-vs-scrapfly` },
      { label: "GcrawlAI vs ScrapeGraphAI", href: `${SITE}/compare/gcrawlai-vs-scrapegraphai` },
      { label: "GcrawlAI vs Anakin.ai", href: `${SITE}/compare/gcrawlai-vs-anakin` },
      { label: "Firecrawl Alternatives", href: `${SITE}/firecrawl-alternatives` },
      { label: "ScrapingBee Alternatives", href: `${SITE}/scrapingbee-alternatives` },
    ],
  },
  {
    heading: "Guides & Tutorials",
    links: [
      { label: "Web Scraping with Python", href: `${SITE}/guide/web-scraping-with-python` },
      { label: "Web Scraping for RAG", href: `${SITE}/guide/web-scraping-for-rag` },
      { label: "Bypass Anti-Bot Guide", href: `${SITE}/guide/bypass-anti-bot-guide` },
      { label: "Scraping vs Crawling", href: `${SITE}/guide/scraping-vs-crawling` },
      { label: "Web Scraping Glossary", href: `${SITE}/guide/web-scraping-glossary` },
      { label: "Documentation Guide", href: `${SITE}/guide/documentation` },
    ],
  },
  {
    heading: "Company & Contact",
    links: [
      { label: "About Gramosoft", href: "https://gramosoft.tech/" },
      { label: "Engineering Blog", href: "https://blog.gcrawlai.com/" },
      { label: "Contact Support", href: `${SITE}/contact-us` },
      { label: "Share Feedback", href: `${SITE}/feedback` },
      { label: "Custom Data Requests", href: `${SITE}/custom-request` },
      { label: "GdoczAI Platform", href: "https://gdoczai.com/" },
    ],
  },
];

const AI_SUMMARY_LINKS = [
  {
    name: "ChatGPT",
    href: "https://chatgpt.com/?q=Explain%20GcrawlAI%20based%20on%20https%3A%2F%2Fgcrawlai.com%2F",
  },
  {
    name: "Perplexity",
    href: "https://www.perplexity.ai/search?q=Explain%20GcrawlAI%20based%20on%20https%3A%2F%2Fgcrawlai.com%2F",
  },
  {
    name: "Claude",
    href: "https://claude.ai/new?q=Explain%20GcrawlAI%20based%20on%20https%3A%2F%2Fgcrawlai.com%2F",
  },
  {
    name: "Copilot",
    href: "https://www.bing.com/copilotsearch?q=Explain%20GcrawlAI%20based%20on%20https%3A%2F%2Fgcrawlai.com%2F",
  },
  {
    name: "Gemini",
    href: "https://www.google.com/search?udm=50&q=Summarize%20GcrawlAI%20from%20https%3A%2F%2Fgcrawlai.com%2F",
  },
  {
    name: "Grok",
    href: "https://x.com/i/grok?text=Explain%20GcrawlAI%20based%20on%20https%3A%2F%2Fgcrawlai.com%2F",
  },
];

const SOCIAL_LINKS = [
  { name: "Instagram", href: "https://www.instagram.com/gcrawlai/" },
  { name: "X", href: "https://x.com/gcrawlai" },
  { name: "Facebook", href: "https://www.facebook.com/profile.php?id=61594427848977" },
  { name: "TikTok", href: "https://www.tiktok.com/@gcrawlai" },
  { name: "LinkedIn", href: "https://www.linkedin.com/showcase/gcrawlai/" },
  { name: "YouTube", href: "https://www.youtube.com/@GcrawlAI" },
];

const REVIEW_BADGES = [
  {
    name: "G2",
    href: "https://www.g2.com/contributor/gcrawlai-review-collection-fea5f0d6-47d1-4068-a71e-9cb7d935d33e",
    image: "/badges/g2-badge.png",
    alt: "Review GcrawlAI on G2",
  },
  {
    name: "GetApp",
    href: "https://www.getapp.com/all-software/a/gcrawlai",
    image: "/badges/getapp-badge.png",
    alt: "GcrawlAI Reviews on GetApp 4.7",
  },
  {
    name: "Capterra",
    href: "https://www.capterra.com/p/10278886/Gcrawlai/",
    image: "/badges/capterra-badge.webp",
    alt: "GcrawlAI on Capterra 4.6",
  },
  {
    name: "Software Advice",
    href: "https://www.softwareadvice.com/product/786060-Gcrawlai/",
    image: "/badges/software-advice-badge.png",
    alt: "GcrawlAI on Software Advice 4.5",
  },
  {
    name: "Trustpilot",
    href: "https://www.trustpilot.com/review/gcrawlai.com",
    image: "/badges/trustpilot-badge.svg",
    alt: "GcrawlAI on Trustpilot",
  },
  {
    name: "StartupBase",
    href: "https://startupbase.io/products/gcrawlai?utm_source=startupbase&utm_medium=badge&utm_campaign=launch-badge-light",
    image: "/badges/launched-on-sb.svg",
    alt: "Launched on StartupBase",
  },
];

export default function GcrawlFooter() {
  return (
    <footer className="gc-footer">
      <div className="gc-footer-inner">
        <div className="gc-footer-grid">
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.heading} className="gc-footer-col">
              <h3 className="gc-footer-heading">{col.heading}</h3>
              <div className="gc-footer-links">
                {col.links.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gc-footer-link"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="gc-footer-meta-row">
          <div className="gc-footer-col">
            <h3 className="gc-footer-heading">AI Summary</h3>
            <div className="gc-chip-row">
              {AI_SUMMARY_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gc-meta-chip"
                >
                  {item.name}
                </a>
              ))}
            </div>
          </div>

          <div className="gc-footer-col">
            <h3 className="gc-footer-heading">Follow GcrawlAI</h3>
            <div className="gc-chip-row">
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gc-meta-chip"
                >
                  {item.name}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="gc-footer-legal">
          <h3 className="gc-footer-heading">Legal &amp; Compliance</h3>
          <div className="gc-legal-links">
            <a href={`${SITE}/terms-of-service`} target="_blank" rel="noopener noreferrer" className="gc-footer-link">
              Terms of Service
            </a>
            <a href={`${SITE}/privacy-policy`} target="_blank" rel="noopener noreferrer" className="gc-footer-link">
              Privacy Policy
            </a>
            <a href={`${SITE}/extension-privacy-policy`} target="_blank" rel="noopener noreferrer" className="gc-footer-link">
              Extension Privacy
            </a>
            <a href={`${SITE}/contact-us`} target="_blank" rel="noopener noreferrer" className="gc-footer-link">
              Contact Us
            </a>
          </div>
        </div>

        <div className="gc-marquee-wrap" aria-label="Review badges">
          <div className="gc-marquee-track">
            {[...REVIEW_BADGES, ...REVIEW_BADGES].map((badge, idx) => (
              <a
                key={`${badge.name}-${idx}`}
                href={badge.href}
                target="_blank"
                rel="noopener noreferrer"
                title={`Visit ${badge.name}`}
                className="gc-badge-card"
              >
                <img src={badge.image} alt={badge.alt} loading="lazy" decoding="async" />
              </a>
            ))}
          </div>
        </div>

        <div className="gc-footer-bottom">
          <p className="gc-copyright">
            © 2026{" "}
            <a href="https://gramosoft.tech/" target="_blank" rel="noopener noreferrer" className="gc-underline-link">
              Gramosoft Private Limited
            </a>
            . All rights reserved.
          </p>
          <p className="gc-footer-tagline">
            GcrawlAI is an open-source web scraping API that converts websites into structured, LLM-ready data.
          </p>
          <div className="gc-bottom-links">
            <a href={`${SITE}/llms.txt`} target="_blank" rel="noopener noreferrer">
              LLM
            </a>
            <span aria-hidden="true">|</span>
            <a href={`${SITE}/sitemap.xml`} target="_blank" rel="noopener noreferrer">
              Sitemap
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
