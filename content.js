// ============================================
// === CONFIGURATION & CONSTANTS ===
// ============================================

const CONFIG = {
  // Timeouts
  VALIDATION_TIMEOUT: 5000,        // Image validation timeout (ms)
  NAVIGATION_DELAY: 500,            // Delay before auto-navigation (ms)
  OBSERVER_DEBOUNCE: 200,           // MutationObserver debounce (ms)
  OBSERVER_HASH_DELAY: 500,         // Hash change delay (ms)

  // Button Selectors
  NEXT_BUTTON_SELECTORS: [
    'a#next',
    'a.next',
    '#btnNext',
    '.btn-next',
    'div.next',
    'a[href*="next"]'
  ],

  PREV_BUTTON_SELECTORS: [
    'a#prev',
    'a.prev',
    '[data-action="prev"]'
  ],

  NEXT_CHAPTER_SELECTORS: [
    '[data-action="chapter.next"]',
    'a[href*="chapter"]'
  ],

  // Container Selectors
  CONTAINER_SELECTORS: ['#manga', '.manga-box'],
  IMAGE_SELECTOR: 'img:not(.dual-view-next-img)',

  // Keywords
  NEXT_KEYWORDS: ['下一页', '下页', '下一章', 'Next Page', 'Next'],
  PREV_KEYWORDS: ['上一页', '上页', 'Previous', 'Prev'],
  NEXT_CHAPTER_KEYWORDS: ['下一章', 'Next Chapter']
};

// ============================================
// === STATE MANAGEMENT ===
// ============================================

// Helper: robustly find the "Next" button within a given scope (document or element)
function findNextBtn(scope = document) {
  // 1. Try finding by CSS selectors
  const selectors = [
    'a#next',
    'a.next',
    '#btnNext',
    '.btn-next',
    'div.next',
    'a[href*="next"]'
  ];

  for (const sel of selectors) {
    const el = scope.querySelector(sel);
    if (el && (scope === document ? el.offsetParent !== null : true)) {
      // Visibility check (offsetParent) only works for elements in the live DOM
      return el;
    }
  }

  // 2. Try finding by text content (Chinese and English)
  const keywords = ['下一页', '下页', '下一章', 'Next Page', 'Next'];
  // querySelectorAll in scope
  const links = scope.querySelectorAll('a, button, div[role="button"], div');

  return Array.from(links).find(el => {
    const text = el.textContent.trim();
    // Visibility check only for live DOM
    const visible = scope === document ? el.offsetParent !== null : true;
    return visible && keywords.some(kw => text === kw || text.includes(kw));
  });
}

// Wrapper for main document
function getNextBtn() {
  return findNextBtn(document);
}

document.addEventListener('keydown', function (e) {
  if (e.code === 'Space') {
    e.preventDefault(); // Prevent default scrolling

    console.log('Manga Fitter: Space pressed, looking for next page...');

    let nextEl = getNextBtn();

    // Fallback: Try clicking the main manga image (common on mobile sites)
    if (!nextEl) {
      const mangaImage = document.querySelector('#manga img') ||
        document.querySelector('.manga-box img') ||
        document.querySelector('img[id^="manga"]');
      if (mangaImage) {
        // In dual view, we might have two images. This fallback usually clicks the first one found.
        nextEl = mangaImage;
      }
    }

    if (nextEl) {
      console.log('Manga Fitter: Navigating via', nextEl);
      nextEl.click();
    } else {
      console.log('Manga Fitter: No next page element found.');
    }
  }
});

// --- Dual Page View Logic (Robust SPA Support) ---

let currentImageSrc = '';
let isProcessing = false;

// --- Debug Overlay ---
let debugOverlay = null;

function updateDebugStatus(msg, isError = false) {
  if (!debugOverlay) {
    debugOverlay = document.createElement('div');
    debugOverlay.style.position = 'fixed';
    debugOverlay.style.bottom = '10px';
    debugOverlay.style.left = '10px';
    debugOverlay.style.background = 'rgba(0, 0, 0, 0.7)';
    debugOverlay.style.color = '#0f0';
    debugOverlay.style.padding = '5px 10px';
    debugOverlay.style.fontSize = '12px';
    debugOverlay.style.zIndex = '99999';
    debugOverlay.style.fontFamily = 'monospace';
    debugOverlay.style.pointerEvents = 'none';
    document.body.appendChild(debugOverlay);
  }
  debugOverlay.textContent = msg;
  debugOverlay.style.color = isError ? '#ff4444' : '#0f0';
}

// Main function to attempt dual view
async function tryDualView() {
  if (isProcessing) return;

  const container = document.querySelector('#manga') || document.querySelector('.manga-box');
  if (!container) {
    updateDebugStatus('Waiting: No container #manga or .manga-box');
    return;
  }

  // Check if we already have the second image (avoid duplicating)
  if (container.querySelector('.dual-view-next-img')) {
    updateDebugStatus('Dual View Active');
    return;
  }

  // Robustly find the main manga image
  // 1. Get all images in container that aren't ours
  const candidates = Array.from(container.querySelectorAll('img:not(.dual-view-next-img)'));

  // 2. Filter for likely manga definition (matches number pattern)
  // Regex: finds the last number in the filename before extension
  const filenameRegex = /(\d+)(\.[a-z]{3,4}|_[a-z]+)(\?.*)?$/i;

  // Find the first candidate that looks like a manga page (and is visible)
  const mainImg = candidates.find(img => {
    return img.offsetParent !== null && filenameRegex.test(img.src);
  }) || candidates[0]; // Fallback to first image if none match strictly

  if (!mainImg || !mainImg.src) {
    updateDebugStatus('Error: No main image found');
    return;
  }

  // Avoid re-running for the exact same page content if logic already ran
  if (mainImg.src === currentImageSrc) return;
  currentImageSrc = mainImg.src;

  isProcessing = true;
  updateDebugStatus(`Analyzing: ${mainImg.src.split('/').pop()}`);

  console.log('Manga Fitter: Analyzing page for dual view...', mainImg.src);

  try {
    // Determine Navigation Mode
    const nextBtn = getNextBtn();
    let useHashMode = false;

    // 1. Check window hash (SPA indicator)
    if (window.location.hash.includes('p=')) {
      useHashMode = true;
    }
    // 2. Check Button Link (javascript: usually means SPA)
    else if (nextBtn) {
      const rawHref = nextBtn.getAttribute('href');
      const fullHref = nextBtn.href;

      if (!rawHref ||
        rawHref.trim() === '#' ||
        (rawHref.toLowerCase().startsWith('javascript:') && !rawHref.includes('void')) ||
        (fullHref && fullHref.toLowerCase().startsWith('javascript:'))) {
        useHashMode = true;
      }
      else if (nextBtn.hasAttribute('onclick')) {
        useHashMode = true;
      }
    }

    if (useHashMode) {
      await handleHashMode(container, nextBtn, mainImg);
    } else {
      // Pass the mainImg so we can compare src patterns if needed
      await handleFetchMode(container, nextBtn);
    }
  } catch (err) {
    console.error('Manga Fitter: General error in dual view logic:', err);
    updateDebugStatus(`Error: ${err.message}`, true);
  } finally {
    isProcessing = false;
  }
}

// Mode 1: Fetching (Standard HTTP links)
async function handleFetchMode(container, currentNextLink) {
  if (!currentNextLink) {
    updateDebugStatus('Fetch Mode: No Next Link');
    return;
  }

  // FINAL SAFETY CHECK: Only fetch if we are 100% sure it's a real URL
  let targetUrl = currentNextLink.href;

  if (!targetUrl ||
    targetUrl.toLowerCase().startsWith('javascript:') ||
    targetUrl.includes('#')) {
    console.log('Manga Fitter: Aborting fetch, URL is not standard:', targetUrl);
    updateDebugStatus('Fetch Mode: Invalid URL');
    return;
  }

  // Double check protocol
  try {
    const u = new URL(targetUrl);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') {
      console.log('Manga Fitter: Aborting fetch, invalid protocol:', u.protocol);
      return;
    }
  } catch (e) {
    return;
  }

  updateDebugStatus(`Fetching: ${targetUrl}`);
  console.log('Manga Fitter: Fetching next page:', targetUrl);

  try {
    const response = await fetch(targetUrl);
    if (!response.ok) {
      updateDebugStatus('Fetch Error: ' + response.status, true);
      return;
    }

    const text = await response.text();
    const doc = new DOMParser().parseFromString(text, 'text/html');

    const nextImage = doc.querySelector('#manga img') ||
      doc.querySelector('.manga-box img') ||
      doc.querySelector('img[id^="manga"]');

    if (nextImage) {
      appendNextImage(container, nextImage.src);

      // Try to find the link for Page + 2 to update navigation
      const theirNextBtn = findNextBtn(doc);
      if (theirNextBtn && theirNextBtn.href) {
        currentNextLink.href = theirNextBtn.href;
      }
    } else {
      updateDebugStatus('Fetch: No image in response', true);
    }
  } catch (err) {
    // If strict ID matching fails, this catch block ensures we don't crash the extension
    console.warn('Manga Fitter safe-fail:', err);
  }
}

// Mode 2: Hash Prediction (SPA)
async function handleHashMode(container, currentNextBtn, mainImg) {
  console.log('Manga Fitter: Running Hash/SPA mode.');
  updateDebugStatus('Mode: Hash/SPA Prediction');

  const currentSrc = mainImg.src;

  // Predict: look for last number group "07(.jpg)"
  const filenameRegex = /(\d+)(\.[a-z]{3,4}|_[a-z]+)(\?.*)?$/i;
  const match = currentSrc.match(filenameRegex);

  if (!match) {
    console.log('Manga Fitter: details not matching regex', currentSrc);
    updateDebugStatus(`Regex Fail: ${currentSrc.slice(-20)}`, true);
    return;
  }

  const [full, numberStr, ext, query] = match;
  // Increment
  const nextNumber = parseInt(numberStr, 10) + 1;
  const nextNumberStr = String(nextNumber).padStart(numberStr.length, '0'); // padding

  const nextSrc = currentSrc.replace(full, nextNumberStr + ext + (query || ''));

  updateDebugStatus(`Checking: ...${nextSrc.split('/').pop()}`);

  // Validate existence before showing
  const exists = await validateImage(nextSrc);
  if (exists) {
    appendNextImage(container, nextSrc);

    // Hijack Navigation if possible
    if (currentNextBtn) {
      hijackNavigation(currentNextBtn);
    }
  } else {
    console.log('Manga Fitter: Next image failed to load', nextSrc);
    updateDebugStatus(`Next Image 404: ${nextNumberStr}`, true);
  }
}

function hijackNavigation(btn) {
  // If we rely on hash p=X, we want target p=X+2
  const hashMatch = window.location.hash.match(/p=(\d+)/);
  if (hashMatch) {
    const currentP = parseInt(hashMatch[1], 10);
    const targetP = currentP + 2;

    // Handle Button Replacement carefully
    const newBtn = btn.cloneNode(true);

    // Ensure we don't accidentally leave a href that causes navigation
    if (newBtn.tagName === 'A') {
      newBtn.removeAttribute('href');
      newBtn.style.cursor = 'pointer'; // keep pointer
    }
    newBtn.removeAttribute('onclick');

    newBtn.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log('Manga Fitter: Skip nav to p=' + targetP);
      window.location.hash = '#p=' + targetP;
    };
    btn.replaceWith(newBtn);
  }
}

function appendNextImage(container, src) {
  const newImg = document.createElement('img');
  newImg.src = src;
  newImg.className = 'dual-view-next-img';
  container.appendChild(newImg);

  // Remove the site's overlay click handlers that interfere with our navigation
  const prevOverlay = document.getElementById('prev');
  const nextOverlay = document.getElementById('next');
  if (prevOverlay) prevOverlay.remove();
  if (nextOverlay) nextOverlay.remove();

  // Add our own click handler to the container
  // Use capture phase to intercept before site handlers
  container.addEventListener('click', handleContainerClick, true);

  console.log('Manga Fitter: Success. Dual image added with click navigation.');
  updateDebugStatus('Dual View Active');
}

// Handle clicks on the container
function handleContainerClick(e) {
  e.preventDefault();
  e.stopPropagation();
  e.stopImmediatePropagation();

  const container = e.currentTarget;
  const clickX = e.clientX;
  const containerRect = container.getBoundingClientRect();
  const containerMidpoint = containerRect.left + containerRect.width / 2;

  // Right-to-left reading: 
  // - Click on RIGHT half (clickX < midpoint) = go BACK (previous pair)
  // - Click on LEFT half (clickX > midpoint) = go FORWARD (next pair)
  const offset = clickX < containerMidpoint ? -2 : 2;

  console.log(`Manga Fitter: Click at ${clickX}, midpoint ${containerMidpoint}, offset ${offset}`);
  navigateByOffset(offset);
}

// Navigate by offset (e.g., +2 for next pair, -2 for previous pair)
function navigateByOffset(offset) {
  const hashMatch = window.location.hash.match(/p=(\d+)/);
  let currentP;

  if (hashMatch) {
    currentP = parseInt(hashMatch[1], 10);
  } else {
    // No hash means we're on page 1 (first page of chapter)
    currentP = 1;
  }

  const targetP = Math.max(1, currentP + offset); // Don't go below page 1
  console.log(`Manga Fitter: Navigation p=${currentP} -> p=${targetP}`);
  window.location.hash = '#p=' + targetP;
}

// Helper to find previous button
function findPrevBtn() {
  const selectors = ['a#prev', 'a.prev', '[data-action="prev"]'];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.offsetParent !== null) return el;
  }
  const keywords = ['上一页', '上页', 'Previous', 'Prev'];
  return Array.from(document.querySelectorAll('a, button')).find(el => {
    const text = el.textContent.trim();
    return el.offsetParent !== null && keywords.some(kw => text.includes(kw));
  });
}

function validateImage(url) {
  return new Promise(resolve => {
    const img = new Image();
    const tm = setTimeout(() => resolve(false), 5000); // 5s timeout
    img.onload = () => { clearTimeout(tm); resolve(true); };
    img.onerror = () => { clearTimeout(tm); resolve(false); };
    img.src = url;
  });
}

// --- Data Injection & State ---
let mangaData = null;

// Inject script to access page context
const script = document.createElement('script');
script.src = chrome.runtime.getURL('inject.js');
script.onload = function () {
  this.remove();
};
(document.head || document.documentElement).appendChild(script);

// Listen for data
window.addEventListener('message', function (event) {
  if (event.source !== window || !event.data || event.data.type !== 'MANGA_FITTER_DATA') return;

  console.log('Manga Fitter: Received SMH data', event.data.data);
  mangaData = event.data.data;
  updateDebugStatus('Source: Internal API (SMH)');
  // Trigger logic now that we have truth
  tryDualView();
});

// --- Initialization & Observer ---

// Run initially
window.addEventListener('load', tryDualView);

// Watch for URL hash changes (SPA navigation)
window.addEventListener('hashchange', () => {
  // Reset state on hash change slightly
  currentImageSrc = '';
  // Force clearing the second image if it exists from previous page
  const dualImg = document.querySelector('.dual-view-next-img');
  if (dualImg) dualImg.remove();

  setTimeout(tryDualView, 500);
});

// Watch for DOM changes (if image src changes without hash change)
const observer = new MutationObserver((mutations) => {
  for (const m of mutations) {
    if (m.type === 'attributes' && m.attributeName === 'src' && m.target.tagName === 'IMG') {
      // Main image changed
      setTimeout(tryDualView, 200);
    }
    else if (m.type === 'childList' && m.addedNodes.length > 0) {
      // Container content replaced
      if (m.target.id === 'manga' || m.target.classList.contains('manga-box')) {
        setTimeout(tryDualView, 200);
      }
    }
  }
});

// Start observing document body for broad changes, or specific container if found
const targetNode = document.querySelector('#manga') || document.body;
if (targetNode) {
  observer.observe(targetNode, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src']
  });
}

// Helper to construct URL from SMH data
function getUrlFromData(index) {
  if (!mangaData || !mangaData.files || !mangaData.path) return null;
  const file = mangaData.files[index];
  if (!file) return null;
  // SMH.path usually has query params, we might need to handle it.
  // Standard format on site: https://i.hamreus.com{path}{file}?e={...}&m={...}
  // Actually, look at the `curl` output: 
  // files: ["/3/h/4/0/u%a%6%7%b%8%9.2.5", ...]
  // These look like partial paths.

  // CAUTION: The 'files' and 'path' might be complicated.
  // Ideally we should use the same logic as the site.
  // But usually: host + path + file + query
  // Let's rely on the FACT that we can see the current main image src.
  // We can try to replace the filename part of the current src with the next filename from the array.

  return file;
}

// Rewritten tryDualView to prefer Data over DOM
async function tryDualView() {
  if (isProcessing) return;

  const container = document.querySelector('#manga') || document.querySelector('.manga-box');
  if (!container) {
    updateDebugStatus('Waiting: No container');
    return;
  }

  // Check if we already have the second image (avoid duplicating)
  if (container.querySelector('.dual-view-next-img')) {
    // If we are relying on hash, verify we are still on the right pair?
    // For now, assume if it exists, it's good.
    return;
  }

  isProcessing = true;

  try {
    let nextSrc = null;

    // STRATEGY 1: Use Injected Data (Best)
    if (mangaData && mangaData.files) {
      // Find current index
      // 1. From Hash
      let currentIndex = 0;
      const hashMatch = window.location.hash.match(/p=(\d+)/);
      if (hashMatch) {
        currentIndex = parseInt(hashMatch[1], 10) - 1; // 0-based
      }

      if (currentIndex >= 0 && currentIndex < mangaData.files.length - 1) {
        const nextFilePartial = mangaData.files[currentIndex + 1];

        // We need to construct the full URL.
        // The site usually does: host + path + file + query
        // Let's look at the main image src to steal the host/path/query
        const mainImg = container.querySelector('img:not(.dual-view-next-img)');
        if (mainImg) {
          const currentFullSrc = mainImg.src;
          // This is tricky if filenames are vastly different.
          // But usually they share the base path.

          // Let's just try to swap the filename if possible, 
          // OR use the 'path' from data if we can figure it out.

          // Simple approach: Use typical sequence if file string matches
          // If data.files is simple ['01.jpg', '02.jpg'], it's easy.
          // If it's the weird encoded stuff "/3/h/...", it IS the path.

          // Check if the current src contains one of the file strings?
          // Or just assume `path` + `file` + `query`

          const host = 'https://i.hamreus.com'; // Common reading host
          // Or dynamic?

          // Better:
          nextSrc = host + mangaData.path + nextFilePartial;

          // Add Query params? 
          // The `curl` script had 'e' and 'm' params attached to SMH.
          // window.SMH.e, window.SMH.m
          if (mangaData.e && mangaData.m) {
            nextSrc += `?e=${mangaData.e}&m=${mangaData.m}`;
          }

          updateDebugStatus(`Data Prediction: Index ${currentIndex} -> ${currentIndex + 1}`);
        }
      }
    }

    // STRATEGY 2: Fallback to Regex / DOM if Data failed or script not ready
    if (!nextSrc) {
      const mainImg = container.querySelector('img:not(.dual-view-next-img)');
      if (mainImg) {
        const currentSrc = mainImg.src;

        // New flexible regex: finds the LAST sequence of digits before the query params
        // This handles: img659 拷贝.jpg.webp, IMG_0034副本.jpg.webp, 001.jpg, etc.
        // Split by ? first to isolate query params
        const [urlPart, queryPart] = currentSrc.split('?');

        // Find all digit sequences in the URL part
        const digitMatches = [...urlPart.matchAll(/(\d+)/g)];

        if (digitMatches.length > 0) {
          // Get the last digit sequence (most likely the page number)
          const lastMatch = digitMatches[digitMatches.length - 1];
          const numberStr = lastMatch[0];
          const numberIndex = lastMatch.index;

          // Increment the number
          const nextNumber = parseInt(numberStr, 10) + 1;
          const nextNumberStr = String(nextNumber).padStart(numberStr.length, '0');

          // Replace in the URL
          nextSrc = urlPart.substring(0, numberIndex) +
            nextNumberStr +
            urlPart.substring(numberIndex + numberStr.length);

          // Add back query params if they exist
          if (queryPart) {
            nextSrc += '?' + queryPart;
          }

          updateDebugStatus(`Regex: ${numberStr} -> ${nextNumberStr}`);
        } else {
          updateDebugStatus('Regex: No number found', true);
        }
      }
    }
    if (nextSrc) {
      console.log('Manga Fitter: Next Src candidate:', nextSrc);
      const exists = await validateImage(nextSrc);
      if (exists) {
        appendNextImage(container, nextSrc);

        // Update Navigation
        const nextBtn = getNextBtn();
        if (nextBtn) hijackNavigation(nextBtn);
      } else {
        // Image 404 - likely end of chapter
        console.log('Manga Fitter: Next image not found, checking for next chapter...');
        updateDebugStatus('End of chapter, loading next...', false);

        // Try to find and click the "Next Chapter" button
        const nextChapterBtn = document.querySelector('[data-action="chapter.next"]') ||
          document.querySelector('a[href*="chapter"]') ||
          Array.from(document.querySelectorAll('a')).find(a =>
            a.textContent.includes('下一章') ||
            a.textContent.includes('Next Chapter')
          );

        if (nextChapterBtn) {
          console.log('Manga Fitter: Found next chapter button, navigating...');
          setTimeout(() => nextChapterBtn.click(), 500);
        } else {
          updateDebugStatus('Next Image 404 (Last chapter?)', true);
        }
      }
    } else {
      updateDebugStatus('No Strategy Worked', true);
    }

  } catch (err) {
    console.error(err);
    updateDebugStatus('Error: ' + err.message, true);
  } finally {
    isProcessing = false;
  }
}
