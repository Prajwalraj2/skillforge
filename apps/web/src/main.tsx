/**
 * main.tsx - Application Entry Point
 * 
 * This is where React mounts the application to the DOM.
 * Sets up:
 * - React StrictMode for development warnings
 * - Global CSS styles
 * - Router provider
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppRouter } from '@/router';
import './index.css';

// Get the root element from index.html
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found. Make sure index.html has a div with id="root"');
}

// Create React root and render the app
createRoot(rootElement).render(
  <StrictMode>
    <AppRouter />
  </StrictMode>
);
