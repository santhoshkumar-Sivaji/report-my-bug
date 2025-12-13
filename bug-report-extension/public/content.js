const logs = [];
const networkActivity = [];
const MAX_LOGS = 50;

// Helper function to safely stringify request bodies
const getRequestBody = async (body) => {
  if (!body) {
    return null;
  }
  if (body instanceof ReadableStream) {
    const reader = body.getReader();
    const chunks = [];
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    const blob = new Blob(chunks);
    return await new Response(blob).text();
  }
  if (body instanceof Blob || body instanceof FormData) {
      return await new Response(body).text();
  }
  return body.toString();
};

// Console log capturing
const originalConsole = {
  log: console.log,
  warn: console.warn,
  error: console.error,
  info: console.info,
};

const addToLogs = (type, ...args) => {
  if (logs.length >= MAX_LOGS) {
    logs.shift();
  }
  logs.push(`[${type}] ${args.join(' ')}`);
};

console.log = (...args) => {
  addToLogs('LOG', ...args);
  originalConsole.log.apply(console, args);
};

console.warn = (...args) => {
  addToLogs('WARN', ...args);
  originalConsole.warn.apply(console, args);
};

console.error = (...args) => {
  addToLogs('ERROR', ...args);
  originalConsole.error.apply(console, args);
};

console.info = (...args) => {
  addToLogs('INFO', ...args);
  originalConsole.info.apply(console, args);
};

// Network activity capturing
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  const [url, config] = args;
  const method = config?.method?.toUpperCase() || 'GET';

  if (['GET', 'POST', 'PUT'].includes(method)) {
    const payload = await getRequestBody(config?.body);
    const requestData = {
      url: url.toString(),
      method,
      payload,
      status: null,
    };

    try {
      const response = await originalFetch(...args);
      requestData.status = response.status;
      networkActivity.push(requestData);
      return response;
    } catch (error) {
      requestData.status = 'Error';
      networkActivity.push(requestData);
      throw error;
    }
  }

  return originalFetch(...args);
};

const originalXhrOpen = XMLHttpRequest.prototype.open;
const originalXhrSend = XMLHttpRequest.prototype.send;

XMLHttpRequest.prototype.open = function (method, url) {
  this._method = method;
  this._url = url;
  originalXhrOpen.apply(this, arguments);
};

XMLHttpRequest.prototype.send = function (body) {
  const method = this._method.toUpperCase();
  if (['GET', 'POST', 'PUT'].includes(method)) {
      const requestData = {
          url: this._url,
          method: method,
          payload: body ? body.toString() : null,
          status: null,
      };

      this.addEventListener('load', () => {
          requestData.status = this.status;
          networkActivity.push(requestData);
      });

      this.addEventListener('error', () => {
          requestData.status = 'Error';
          networkActivity.push(requestData);
      });
  }
  originalXhrSend.apply(this, arguments);
};


chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getLogs") {
    sendResponse({ logs });
  } else if (request.action === "getNetworkActivity") {
    sendResponse({ networkActivity });
  }
  return true;
});
