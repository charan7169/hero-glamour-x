import fs from "node:fs";
import path from "node:path";
import { chromium, Browser } from "playwright";

export interface BrowserInspectionEvidence {
  executed: boolean;
  runtimeVerified: boolean;
  browserEngine: string;
  browserProvider: "browserless" | "remote-cdp" | "local-chromium" | "local-msedge" | "none";
  viewportsTested: string[];
  screenshotPaths: string[];
  consoleErrors: string[];
  pageErrors: string[];
  metrics: {
    domContentLoadedMs: number;
    loadMs: number;
    lcpMs: number | null;
    horizontalOverflowDesktopPx: number;
    horizontalOverflowTabletPx: number;
    horizontalOverflowMobilePx: number;
    smallTapTargetsMobile: number;
    missingAltImages: number;
    h1Count: number;
    pageScrollable: boolean;
    scrollDeltaPx: number;
    scrollAnimationResponded: boolean;
    keyboardTabFocused: boolean;
    focusedTagName: string | null;
    reducedMotionBehaviorChanged: boolean;
    webglDetected: boolean;
    webglRenderedNonZeroPixels: boolean;
    webglContextRecovered: boolean | null;
  };
  observedFacts: string[];
  error?: string;
}

async function launchBrowser(): Promise<Browser> {
  // Option 1 (Free Cloud): Remote Chromium via Browserless.io / Playwright WS / CDP endpoint
  const remoteWs =
    process.env.BROWSERLESS_WS_ENDPOINT?.trim() ||
    process.env.CDP_WS_ENDPOINT?.trim() ||
    process.env.PLAYWRIGHT_WS_ENDPOINT?.trim();
  if (remoteWs) {
    try {
      return remoteWs.includes("/playwright")
        ? await chromium.connect(remoteWs)
        : await chromium.connectOverCDP(remoteWs);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to connect to remote Chromium endpoint: ${msg}`);
    }
  }

  const customExec = process.env.CHROMIUM_EXECUTABLE_PATH?.trim();
  const candidates = [
    customExec,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ].filter((p): p is string => Boolean(p && fs.existsSync(p)));

  let primaryErr: unknown;
  try {
    return await chromium.launch({ headless: true });
  } catch (err) {
    primaryErr = err;
  }

  for (const executablePath of candidates) {
    try {
      return await chromium.launch({ headless: true, executablePath });
    } catch {
      // try next candidate
    }
  }

  // Only attempt Microsoft Edge channel on Windows desktop hosts
  if (process.platform === "win32") {
    try {
      return await chromium.launch({ headless: true, channel: "msedge" });
    } catch {
      // fall through to primary error
    }
  }

  const baseMsg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
  throw new Error(
    `Playwright Chromium unavailable on ${process.platform}. Set BROWSERLESS_WS_ENDPOINT (free remote Chromium), CHROMIUM_EXECUTABLE_PATH, or run "npx playwright install chromium". Original error: ${baseMsg}`
  );
}

export async function runPlaywrightInspection(params: {
  html?: string;
  url?: string;
  outputDir: string;
  sandboxNetwork?: boolean;
  timeoutMs?: number;
}): Promise<BrowserInspectionEvidence> {
  fs.mkdirSync(params.outputDir, { recursive: true });
  const screenshotPaths: string[] = [];
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const timeoutMs = params.timeoutMs ?? 12_000;

  let browser: Browser | null = null;
  try {
    browser = await launchBrowser();
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });

    // Inject real LCP PerformanceObserver before document scripts run
    await context.addInitScript(() => {
      (window as any).__uiuxLcpMs = null;
      try {
        const po = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last) (window as any).__uiuxLcpMs = Math.round(last.startTime);
        });
        po.observe({ type: "largest-contentful-paint", buffered: true });
      } catch {
        // unsupported
      }
    });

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
    page.setDefaultTimeout(timeoutMs);
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    if (params.html) {
      await page.setContent(params.html, { waitUntil: "load" });
    } else if (params.url) {
      await page.goto(params.url, { waitUntil: "domcontentloaded", timeout: timeoutMs });
    } else {
      throw new Error("Either html or url is required for Playwright inspection.");
    }

    await page.waitForTimeout(300);

    // 1. Desktop 1440x900
    const desktopShot = path.join(params.outputDir, "desktop-1440x900.png");
    await page.screenshot({ path: desktopShot, fullPage: false });
    screenshotPaths.push(desktopShot);

    const desktopMetrics = await page.evaluate(async () => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const imgs = Array.from(document.querySelectorAll("img"));
      const missingAlt = imgs.filter((i) => !i.hasAttribute("alt")).length;
      const h1s = document.querySelectorAll("h1").length;
      const overflow = Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth);
      const scrollable = document.documentElement.scrollHeight > window.innerHeight + 10;

      // Capture pre-scroll state of animated/scroll-driven targets (including generic elements with transform/opacity/clip-path)
      const preScrollAttr = document.documentElement.getAttribute("data-scroll-progress") || "";
      const candidates = Array.from(document.querySelectorAll("[data-scroll-target], [data-animate], canvas, h1, main section, main div, [style*='transform'], [class*='record'], [class*='box'], [id]"));
      const animTargets = candidates.slice(0, 40);
      const preTransforms = animTargets.map((el) => {
        const cs = getComputedStyle(el);
        return `${cs.transform}|${cs.opacity}|${cs.clipPath}`;
      });

      // WebGL rendered pixel + async context-loss recovery check
      const canvas = document.querySelector("canvas");
      let webgl = false;
      let renderedNonZero = false;
      let contextRecovered: boolean | null = null;
      if (canvas) {
        try {
          const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
          if (gl) {
            webgl = true;
            const w = Math.min(32, canvas.width || 32);
            const h = Math.min(32, canvas.height || 32);
            const x = Math.max(0, Math.floor((canvas.width - w) / 2));
            const y = Math.max(0, Math.floor((canvas.height - h) / 2));
            const pixels = new Uint8Array(w * h * 4);
            gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            renderedNonZero = pixels.some((v, idx) => idx % 4 !== 3 && v > 0);
            const ext = gl.getExtension("WEBGL_lose_context");
            if (ext) {
              ext.loseContext();
              await new Promise((r) => setTimeout(r, 100));
              const lostOk = gl.isContextLost();
              try { ext.restoreContext(); } catch { /* ignore */ }
              await new Promise((r) => setTimeout(r, 200));
              contextRecovered = lostOk && !gl.isContextLost();
            }
          }
        } catch {
          // ignore
        }
      }

      return {
        domContentLoadedMs: Math.round(nav?.domContentLoadedEventEnd || 0),
        loadMs: Math.round(nav?.loadEventEnd || 0),
        lcpMs: (window as any).__uiuxLcpMs as number | null,
        overflow,
        missingAlt,
        h1s,
        scrollable,
        preScrollAttr,
        preTransforms,
        webgl,
        renderedNonZero,
        contextRecovered,
      };
    });

    // Scroll verification: scroll down, await 2 animation frames, and verify scrollY + DOM/transform/opacity/clipPath response
    await page.evaluate(async () => {
      window.scrollTo(0, 420);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    await page.waitForTimeout(220);
    const scrollAfter = await page.evaluate((pre) => {
      const scrollDeltaPx = Math.round(window.scrollY);
      const postAttr = document.documentElement.getAttribute("data-scroll-progress") || "";
      const candidates = Array.from(document.querySelectorAll("[data-scroll-target], [data-animate], canvas, h1, main section, main div, [style*='transform'], [class*='record'], [class*='box'], [id]"));
      const animTargets = candidates.slice(0, 40);
      const postTransforms = animTargets.map((el) => {
        const cs = getComputedStyle(el);
        return `${cs.transform}|${cs.opacity}|${cs.clipPath}`;
      });
      const transformChanged = postTransforms.some((t, i) => t !== pre.preTransforms[i]);
      return {
        scrollDeltaPx,
        scrollAnimationResponded: postAttr !== pre.preScrollAttr || transformChanged,
      };
    }, { preScrollAttr: desktopMetrics.preScrollAttr, preTransforms: desktopMetrics.preTransforms });

    // Keyboard Tab focus verification
    await page.keyboard.press("Tab");
    const focusInfo = await page.evaluate(() => {
      const el = document.activeElement;
      return {
        focused: Boolean(el && el !== document.body && el !== document.documentElement),
        tag: el ? el.tagName : null,
      };
    });

    // 2. Tablet 768x1024
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(150);
    const tabletShot = path.join(params.outputDir, "tablet-768x1024.png");
    await page.screenshot({ path: tabletShot, fullPage: false });
    screenshotPaths.push(tabletShot);
    const tabletOverflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));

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

    // 4. Reduced-motion verification: measure actual computed animation/transition change across animated targets
    const beforeReduced = await page.evaluate(() => {
      const els = Array.from(
        document.querySelectorAll("[data-scroll-target], [data-animate], .line-inner, canvas, h1, a, button, main section, main div, [style*='transform'], [class*='record'], [class*='box'], [id]")
      ).slice(0, 40);
      return els.map((el) => {
        const cs = getComputedStyle(el);
        return `${cs.animationDuration}|${cs.transitionDuration}|${cs.animationName}|${cs.transitionProperty}`;
      });
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    await page.waitForTimeout(120);
    const reducedMotionBehaviorChanged = await page.evaluate((prev) => {
      const matches = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!matches) return false;
      const els = Array.from(
        document.querySelectorAll("[data-scroll-target], [data-animate], .line-inner, canvas, h1, a, button, main section, main div, [style*='transform'], [class*='record'], [class*='box'], [id]")
      ).slice(0, 40);
      const after = els.map((el) => {
        const cs = getComputedStyle(el);
        return `${cs.animationDuration}|${cs.transitionDuration}|${cs.animationName}|${cs.transitionProperty}`;
      });
      return after.some((val, idx) => val !== prev[idx]) || document.documentElement.hasAttribute("data-reduced-motion");
    }, beforeReduced);

    const observedFacts = [
      `Captured ${screenshotPaths.length} real Playwright screenshots (1440x900, 768x1024, 390x844).`,
      `Overflow (px) — Desktop: ${desktopMetrics.overflow}, Tablet: ${tabletOverflow}, Mobile: ${mobileMetrics.overflow}.`,
      `Scroll delta: ${scrollAfter.scrollDeltaPx}px; animation responded: ${scrollAfter.scrollAnimationResponded}.`,
      `Keyboard Tab focused: ${focusInfo.focused} (${focusInfo.tag || "none"}); Reduced-motion changed CSS: ${reducedMotionBehaviorChanged}.`,
      desktopMetrics.webgl
        ? `WebGL pixels non-zero: ${desktopMetrics.renderedNonZero}; context recovery: ${String(desktopMetrics.contextRecovered)}.`
        : "No WebGL canvas detected.",
    ];

    const remoteWs =
      process.env.BROWSERLESS_WS_ENDPOINT?.trim() ||
      process.env.CDP_WS_ENDPOINT?.trim() ||
      process.env.PLAYWRIGHT_WS_ENDPOINT?.trim();
    const browserProvider: BrowserInspectionEvidence["browserProvider"] = remoteWs
      ? /browserless\.io/i.test(remoteWs)
        ? "browserless"
        : "remote-cdp"
      : "local-chromium";

    return {
      executed: true,
      runtimeVerified: true,
      browserEngine: "playwright-chromium",
      browserProvider,
      viewportsTested: ["1440x900", "768x1024", "390x844"],
      screenshotPaths,
      consoleErrors,
      pageErrors,
      metrics: {
        domContentLoadedMs: desktopMetrics.domContentLoadedMs,
        loadMs: desktopMetrics.loadMs,
        lcpMs: desktopMetrics.lcpMs,
        horizontalOverflowDesktopPx: desktopMetrics.overflow,
        horizontalOverflowTabletPx: tabletOverflow,
        horizontalOverflowMobilePx: mobileMetrics.overflow,
        smallTapTargetsMobile: mobileMetrics.smallTargets,
        missingAltImages: desktopMetrics.missingAlt,
        h1Count: desktopMetrics.h1s,
        pageScrollable: desktopMetrics.scrollable,
        scrollDeltaPx: scrollAfter.scrollDeltaPx,
        scrollAnimationResponded: scrollAfter.scrollAnimationResponded,
        keyboardTabFocused: focusInfo.focused,
        focusedTagName: focusInfo.tag,
        reducedMotionBehaviorChanged,
        webglDetected: desktopMetrics.webgl,
        webglRenderedNonZeroPixels: desktopMetrics.renderedNonZero,
        webglContextRecovered: desktopMetrics.contextRecovered,
      },
      observedFacts,
    };
  } catch (err: any) {
    return {
      executed: false,
      runtimeVerified: false,
      browserEngine: "playwright-chromium",
      browserProvider: "none",
      viewportsTested: [],
      screenshotPaths,
      consoleErrors,
      pageErrors,
      metrics: {
        domContentLoadedMs: 0,
        loadMs: 0,
        lcpMs: null,
        horizontalOverflowDesktopPx: 0,
        horizontalOverflowTabletPx: 0,
        horizontalOverflowMobilePx: 0,
        smallTapTargetsMobile: 0,
        missingAltImages: 0,
        h1Count: 0,
        pageScrollable: false,
        scrollDeltaPx: 0,
        scrollAnimationResponded: false,
        keyboardTabFocused: false,
        focusedTagName: null,
        reducedMotionBehaviorChanged: false,
        webglDetected: false,
        webglRenderedNonZeroPixels: false,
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
