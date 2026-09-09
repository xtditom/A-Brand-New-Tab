import { render } from 'preact';
import App from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import './styles/base.css';
import './styles/page.css';
import './styles/settings.css';
import './styles/widgets.css';
import './styles/online.css';

render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
  document.getElementById('app')!,
);
