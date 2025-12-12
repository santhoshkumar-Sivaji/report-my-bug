import React, { useState } from 'react';
import './App.css';

function App() {
  const [description, setDescription] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');

  const handleDescriptionChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(event.target.value);
  };

  const handleScreenshotClick = () => {
    chrome.runtime.sendMessage({ action: "takeScreenshot" }, (response) => {
      setScreenshotUrl(response.screenshotUrl);
    });
  };

  const handleSaveClick = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0].id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: "getLogs" }, (response) => {
          const logs = response.logs;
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
          `;
          navigator.clipboard.writeText(markdown);
        });
      }
    });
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
      {screenshotUrl && <img src={screenshotUrl} alt="Screenshot" />}
      <button onClick={handleSaveClick}>Save</button>
    </div>
  );
}

export default App;
