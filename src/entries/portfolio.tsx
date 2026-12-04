import { createRoot } from 'react-dom/client';
import '../index.css';
import { PageShell } from '../components/PageShell';
import { Layout } from '../components/Layout';
import { PortfolioPage } from '../pages/PortfolioPage';

createRoot(document.getElementById('root')!).render(
  <PageShell>
    <Layout>
      <PortfolioPage />
    </Layout>
  </PageShell>
);
