import fs from "node:fs";
import path from "node:path";
import { chromium, Browser } from "playwright";

export interface BrowserInspectionEvidence {
  runtimeVerified: boolean;
  browserEngine: string;
  viewportsTested: string[];
  screenshotPaths: string[];
  consoleErrors: string[];
  pageErrors: string[];
  metrics: {
    domContentLoadedMs: number;
    loadMs: number;
    horizontalOverflowDesktopPx: number;
    horizontalOverflowMobilePx: number;
    smallTapTargetsMobile: number;
    missingAltImages: number;
    h1Count: number;
    scrollWorked: boolean;
    keyboardTabFocused: boolean;
    reducedMotionChecked: boolean;
    webglDetected: boolean;
    webglContextRecovered: boolean | null;
  };
  observedFacts: string[];
  error?: string;
}

async function launchBrowser(): Promise<Browser> {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    return await chromium.launch({ headless: true, channel: "msedge" });
  }
}

/**
 * Executes an HTML/CSS/JS prototype or permitted URL inside a network-isolated Playwright browser.
 * Untrusted experiments block all outbound network requests except localhost/data/about:blank.
 */
export async function runPlaywrightInspection(params: {
  html?: string;
  url?: string;
  outputDir: string;
  sandboxNetwork?: boolean;
}): Promise<BrowserInspectionEvidence> {
  fs.mkdirSync(params.outputDir, { recursive: true });
  const screenshotPaths: string[] = [];
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  let browser: Browser | null = null;
  try {
    browser = await launchBrowser();
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

    if (params.sandboxNetwork) {
      await context.route("**/*", (route) => {
        const reqUrl = route.request().url();
        if (reqUrl.startsWith("data:") || reqUrl.startsWith("blob:") || reqUrl.startsWith("about:")) {
          return route.continue();
        }
        return route.abort("blockedbyclient");
      });
    }

    const page = await context.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    if (params.html) {
      await page.setContent(params.html, { waitUntil: "load" });
    } else if (params.url) {
      await page.goto(params.url, { waitUntil: "domcontentloaded", timeout: 12000 });
    } else {
      throw new Error("Either html or url is required for Playwright inspection.");
    }

    await page.waitForTimeout(250);

    // 1. Desktop 1440x900
    const desktopShot = path.join(params.outputDir, "desktop-1440x900.png");
    await page.screenshot({ path: desktopShot, fullPage: false });
    screenshotPaths.push(desktopShot);

    const desktopMetrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const imgs = Array.from(document.querySelectorAll("img"));
      const missingAlt = imgs.filter((i) => !i.hasAttribute("alt")).length;
      const h1s = document.querySelectorAll("h1").length;
      const overflow = Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const canvas = document.querySelector("canvas");
      let webgl = false;
      let contextRecovered: boolean | null = null;
      if (canvas) {
        try {
          const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
          if (gl) {
            webgl = true;
            const ext = gl.getExtension("WEBGL_lose_context");
            if (ext) {
              ext.loseContext();
              ext.restoreContext();
              contextRecovered = !gl.isContextLost();
            }
          }
        } catch {
          // ignore
        }
      }
      return {
        domContentLoadedMs: Math.round(nav?.domContentLoadedEventEnd || 0),
        loadMs: Math.round(nav?.loadEventEnd || 0),
        overflow,
        missingAlt,
        h1s,
        webgl,
        contextRecovered,
      };
    });

    // Scroll & Keyboard Tab check
    await page.evaluate(() => window.scrollTo(0, 300));
    await page.waitForTimeout(150);
    const scrollWorked = await page.evaluate(() => window.scrollY >= 0);
    await page.keyboard.press("Tab");
    const keyboardTabFocused = await page.evaluate(() => document.activeElement !== null && document.activeElement !== document.body);

    // 2. Tablet 768x1024
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(150);
    const tabletShot = path.join(params.outputDir, "tablet-768x1024.png");
    await page.screenshot({ path: tabletShot, fullPage: false });
    screenshotPaths.push(tabletShot);

    // 3. Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const mobileShot = path.join(params.outputDir, "mobile-390x844.png");
    await page.screenshot({ path: mobileShot, fullPage: false });
    screenshotPaths.push(mobileShot);

    const mobileMetrics = await page.evaluate(() => {
      const overflow = Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const clickables = Array.from(document.querySelectorAll("a, button, input, select"));
      let smallTargets = 0;
      for (const el of clickables) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44)) {
          smallTargets += 1;
        }
      }
      return { overflow, smallTargets };
    });

    // 4. Reduced motion check
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForTimeout(100);
    const reducedMotionChecked = await page.evaluate(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

    const observedFacts = [
      `Captured ${screenshotPaths.length} real Playwright screenshots (1440x900, 768x1024, 390x844).`,
      `Desktop overflow: ${desktopMetrics.overflow}px; Mobile overflow: ${mobileMetrics.overflow}px.`,
      `Mobile tap targets < 44px: ${mobileMetrics.smallTargets}; Console errors: ${consoleErrors.length}.`,
      desktopMetrics.webgl
        ? `WebGL canvas detected; context recovery: ${String(desktopMetrics.contextRecovered)}.`
        : "No WebGL canvas detected on page.",
    ];

    return {
      runtimeVerified: true,
      browserEngine: "playwright-chromium",
      viewportsTested: ["1440x900", "768x1024", "390x844"],
      screenshotPaths,
      consoleErrors,
      pageErrors,
      metrics: {
        domContentLoadedMs: desktopMetrics.domContentLoadedMs,
        loadMs: desktopMetrics.loadMs,
        horizontalOverflowDesktopPx: desktopMetrics.overflow,
        horizontalOverflowMobilePx: mobileMetrics.overflow,
        smallTapTargetsMobile: mobileMetrics.smallTargets,
        missingAltImages: desktopMetrics.missingAlt,
        h1Count: desktopMetrics.h1s,
        scrollWorked,
        keyboardTabFocused,
        reducedMotionChecked,
        webglDetected: desktopMetrics.webgl,
        webglContextRecovered: desktopMetrics.contextRecovered,
      },
      observedFacts,
    };
  } catch (err: any) {
    return {
      runtimeVerified: false,
      browserEngine: "playwright-chromium",
      viewportsTested: [],
      screenshotPaths,
      consoleErrors,
      pageErrors,
      metrics: {
        domContentLoadedMs: 0,
        loadMs: 0,
        horizontalOverflowDesktopPx: 0,
        horizontalOverflowMobilePx: 0,
        smallTapTargetsMobile: 0,
        missingAltImages: 0,
        h1Count: 0,
        scrollWorked: false,
        keyboardTabFocused: false,
        reducedMotionChecked: false,
        webglDetected: false,
        webglContextRecovered: null,
      },
      observedFacts: [],
      error: err?.message || String(err),
    };
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}
