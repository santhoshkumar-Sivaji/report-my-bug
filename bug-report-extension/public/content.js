const logs = [];
const MAX_LOGS = 50;

const originalConsoleLog = console.log;
console.log = (...args) => {
  if (logs.length >= MAX_LOGS) {
    logs.shift();
  }
  logs.push(args.join(' '));
  originalConsoleLog.apply(console, args);
};

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getLogs") {
    sendResponse({ logs: logs });
  }
});
