document.addEventListener('keydown', function (e) {
  if (e.code === 'Space') {
    e.preventDefault(); // Prevent default scrolling

    console.log('Manga Fitter: Space pressed, looking for next page...');

    // List of selectors to try for the "Next" button/link
    const selectors = [
      'a#next',
      'a.next',
      '#btnNext',
      '.btn-next',
      'div.next',
      'a[href*="next"]'
    ];

    let nextEl = null;

    // 1. Try finding by CSS selectors
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el && el.offsetParent !== null) { // Check if visible
        nextEl = el;
        break;
      }
    }

    // 2. Try finding by text content (Chinese and English)
    if (!nextEl) {
      const keywords = ['下一页', '下页', '下一章', 'Next Page', 'Next'];
      const links = document.querySelectorAll('a, button, div[role="button"]');
      nextEl = Array.from(links).find(el => {
        const text = el.textContent.trim();
        return el.offsetParent !== null && keywords.some(kw => text.includes(kw));
      });
    }

    // 3. Fallback: Try clicking the main manga image (common on mobile sites)
    if (!nextEl) {
      const mangaImage = document.querySelector('#manga img') ||
        document.querySelector('.manga-box img') ||
        document.querySelector('img[id^="manga"]');
      if (mangaImage) {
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
