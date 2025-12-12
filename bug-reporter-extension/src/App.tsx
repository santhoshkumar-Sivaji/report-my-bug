import { useState } from 'react';
import './App.css';

function App() {
  const [description, setDescription] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  const handleTakeScreenshot = () => {
    chrome.runtime.sendMessage({ type: 'TAKE_SCREENSHOT' }, (response) => {
      if (response.screenshotUrl) {
        setScreenshotUrl(response.screenshotUrl);
        setStatusMessage('Screenshot captured!');
      } else {
        setStatusMessage('Failed to capture screenshot.');
      }
    });
  };

  const handleSave = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'GET_CONSOLE_LOGS' }, (response) => {
          const consoleLogs = response.logs || ['No console logs captured.'];

          const markdown = `
# Bug Report

## User Description
${description}

## Screenshot
![Screenshot](${screenshotUrl})

## Console Logs
\`\`\`
${consoleLogs.join('\n')}
\`\`\`
`;
          navigator.clipboard.writeText(markdown).then(() => {
            setStatusMessage('Bug report copied to clipboard!');
          }).catch(() => {
            setStatusMessage('Failed to copy to clipboard.');
          });
        });
      } else {
        setStatusMessage('Could not find active tab.');
      }
    });
  };

  return (
    <div className="App">
      <h2>Bug Reporter</h2>
      <button onClick={handleTakeScreenshot}>Take Screenshot</button>
      {screenshotUrl && <img src={screenshotUrl} alt="Screenshot preview" style={{ maxWidth: '100%', marginTop: '10px' }} />}
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Describe the bug..."
        rows={5}
      />
      <button onClick={handleSave} disabled={!screenshotUrl}>Save Report</button>
      {statusMessage && <p>{statusMessage}</p>}
    </div>
  );
}

export default App;
