const consoleLogs: string[] = [];
const MAX_LOGS = 50;

const originalConsole = {
  log: console.log,
  warn: console.warn,
  error: console.error,
};

function addToLogs(type: string, ...args: any[]) {
  const message = args.map(arg => {
    if (arg instanceof Error) {
      return arg.stack;
    }
    try {
      return JSON.stringify(arg);
    } catch (e) {
      return String(arg);
    }
  }).join(' ');

  consoleLogs.push(`[${type.toUpperCase()}] ${new Date().toISOString()}: ${message}`);
  if (consoleLogs.length > MAX_LOGS) {
    consoleLogs.shift();
  }
}

console.log = (...args) => {
  addToLogs('log', ...args);
  originalConsole.log.apply(console, args);
};

console.warn = (...args) => {
  addToLogs('warn', ...args);
  originalConsole.warn.apply(console, args);
};

console.error = (...args) => {
  addToLogs('error', ...args);
  originalConsole.error.apply(console, args);
};

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.type === 'GET_CONSOLE_LOGS') {
    sendResponse({ logs: consoleLogs });
  }
  return true;
});
