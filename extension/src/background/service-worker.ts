chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error('[Placement Copilot] setPanelBehavior error:', err));

chrome.runtime.onInstalled.addListener((details) => {
  console.log(`[Placement Copilot] Extension ${details.reason}.`);
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((err) => console.error('[Placement Copilot] setPanelBehavior error:', err));
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'PC_EXTRACT_ACTIVE_TAB_JD') {
    (async () => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) {
          sendResponse({ ok: false, error: 'No active tab found.' });
          return;
        }
        const url = tab.url ?? '';
        if (
          url.startsWith('chrome://') ||
          url.startsWith('chrome-extension://') ||
          url.startsWith('edge://') ||
          url.startsWith('about:') ||
          url.startsWith('https://chromewebstore.google.com')
        ) {
          sendResponse({
            ok: false,
            error:
              'Cannot read browser system pages. Open a job posting tab or paste the JD manually.',
          });
          return;
        }

        const results = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content/jd-extractor.js'],
        });

        const payload = results?.[0]?.result;
        if (!payload || typeof payload !== 'object' || !('text' in payload)) {
          sendResponse({
            ok: false,
            error: 'Could not extract job description from this page. Try highlighting the JD text or pasting manually.',
          });
          return;
        }
        sendResponse({ ok: true, data: payload });
      } catch (err) {
        sendResponse({
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Failed to inspect the active tab. Try pasting the JD manually.',
        });
      }
    })();
    return true;
  }
  return false;
});
