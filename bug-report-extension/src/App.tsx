import React, { useState, useEffect } from 'react';
import './App.css';

// Mock chrome API for development environment
if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.id) {
  window.chrome = {
    runtime: {
      sendMessage: (message, callback) => {
        console.log('Mock chrome.runtime.sendMessage:', message);
        if (message.action === 'takeScreenshot' && callback) {
          callback({ screenshotUrl: 'https://via.placeholder.com/400x300.png?text=Mock+Screenshot' });
        }
      },
      lastError: undefined,
    },
    tabs: {
      query: (queryInfo, callback) => {
        console.log('Mock chrome.tabs.query:', queryInfo);
        if (callback) {
          callback([{ id: 123 }]);
        }
        return Promise.resolve([{ id: 123 }]);
      },
      sendMessage: (tabId, message, callback) => {
        console.log(`Mock chrome.tabs.sendMessage to tab ${tabId}:`, message);
        if (callback) {
          if (message.action === 'getLogs') {
            callback({ logs: ['[LOG] Mock console log 1', '[WARN] Mock console warning 1'] });
          } else if (message.action === 'getNetworkActivity') {
            callback({
              networkActivity: [
                { url: 'https://api.example.com/data', method: 'GET', status: 200, payload: '{"data":"mock"}' },
                { url: 'https://api.example.com/submit', method: 'POST', status: 404, payload: '{"error":"not found"}' },
              ],
            });
          }
        }
      },
    },
  } as any;
}


interface NetworkRequest {
  url: string;
  method: string;
  status: number | string | null;
  payload: string | null;
}

function App() {
  const [description, setDescription] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [logs, setLogs] = useState<string[]>([]);
  const [logsError, setLogsError] = useState('');
  const [networkActivity, setNetworkActivity] = useState<NetworkRequest[]>([]);
  const [networkError, setNetworkError] = useState('');

  const handleDescriptionChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(event.target.value);
  };

  const handleScreenshotClick = () => {
    chrome.runtime.sendMessage({ action: "takeScreenshot" }, (response) => {
      if (chrome.runtime.lastError) {
        console.error(chrome.runtime.lastError);
        return;
      }
      setScreenshotUrl(response.screenshotUrl);
    });
  };

  const handleGetLogsClick = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: "getLogs" }, (response) => {
          if (chrome.runtime.lastError) {
            setLogsError("Could not retrieve logs. Please refresh the page and try again.");
            setLogs([]);
          } else if (response && response.logs) {
            setLogs(response.logs);
            setLogsError("");
          } else {
             setLogsError("Failed to get logs from content script.");
             setLogs([]);
          }
        });
      }
    });
  };

  const handleGetNetworkActivityClick = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: "getNetworkActivity" }, (response) => {
          if (chrome.runtime.lastError) {
            setNetworkError("Could not retrieve network activity. Please refresh the page and try again.");
            setNetworkActivity([]);
          } else if (response && response.networkActivity) {
            setNetworkActivity(response.networkActivity);
            setNetworkError("");
          } else {
            setNetworkError("Failed to get network activity from content script.");
            setNetworkActivity([]);
          }
        });
      }
    });
  };

  useEffect(() => {
    handleGetLogsClick();
    handleGetNetworkActivityClick();
  }, []);

  const handleSaveClick = () => {
    const networkActivityTable = `
| URL | Method | Status | Payload |
|-----|--------|--------|---------|
${networkActivity.map(req => `| ${req.url} | ${req.method} | ${req.status} | ${req.payload || ''} |`).join('\n')}
`;

    const markdown = `
# Bug Report

## User Description
${description}

## Screenshot
![Screenshot](${screenshotUrl})

## Console Logs
\`\`\`
${logs.join('\n')}
\`\`\`

## Network Activity
${networkActivityTable}
    `;
    navigator.clipboard.writeText(markdown);
  };

  return (
    <div className="App">
      <h1>Bug Report</h1>
      <textarea
        value={description}
        onChange={handleDescriptionChange}
        placeholder="User Description"
      />
      <button onClick={handleScreenshotClick}>Take Screenshot</button>
      <button onClick={handleGetLogsClick}>Refresh Logs</button>
      <button onClick={handleGetNetworkActivityClick}>Refresh Network Activity</button>
      {screenshotUrl && <img src={screenshotUrl} alt="Screenshot" />}
      {logsError && <p className="error">{logsError}</p>}
      <div className="logs-container">
        <h3>Console Logs</h3>
        {logs.map((log, index) => (
          <pre key={index}>{log}</pre>
        ))}
      </div>
      {networkError && <p className="error">{networkError}</p>}
      <div className="network-container">
          <h3>Network Activity</h3>
          <table>
              <thead>
                  <tr>
                      <th>URL</th>
                      <th>Method</th>
                      <th>Status</th>
                      <th>Payload</th>
                  </tr>
              </thead>
              <tbody>
                  {networkActivity.map((req, index) => (
                      <tr key={index}>
                          <td>{req.url}</td>
                          <td>{req.method}</td>
                          <td>{req.status}</td>
                          <td>{req.payload}</td>
                      </tr>
                  ))}
              </tbody>
          </table>
      </div>
      <button onClick={handleSaveClick}>Save to Clipboard</button>
    </div>
  );
}

export default App;
