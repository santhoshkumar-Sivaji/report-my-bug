chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.type === 'TAKE_SCREENSHOT') {
    chrome.tabs.captureVisibleTab(
      { format: 'png' },
      (dataUrl) => {
        sendResponse({ screenshotUrl: dataUrl });
      }
    );
  }
  return true; // Indicates that the response is sent asynchronously
});
