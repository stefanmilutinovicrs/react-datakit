import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'react-datakit/styles.css';
import './index.css';
import { IssueTracker } from './IssueTracker';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element.');

createRoot(root).render(
  <StrictMode>
    <IssueTracker />
  </StrictMode>,
);
