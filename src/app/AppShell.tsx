import type { ReactNode } from 'react';
import logoImage from '../resources/MealMap Food Delivery Logo.png';

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="site-header">
        <div className="page-width header-content">
          <a className="brand" href="#overview" aria-label="MealMap overview">
            <img className="brand-logo" src={logoImage} alt="" aria-hidden="true" />
            <span className="brand-name">MealMap</span>
          </a>

          <nav className="primary-navigation" aria-label="Primary navigation">
            <a href="#overview">MealMap</a>
            <a href="#demo-details">Demo details</a>
          </nav>
        </div>
      </header>

      <main id="main-content" className="page-width main-content">
        {children}
      </main>

      <footer className="site-footer">
        <div className="page-width">
          <p>MealMap is a learning simulation, not a delivery service.</p>
        </div>
      </footer>
    </div>
  );
}
