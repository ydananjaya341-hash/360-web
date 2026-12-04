import { createRoot } from 'react-dom/client';
import '../index.css';
import { PageShell } from '../components/PageShell';
import { Layout } from '../components/Layout';
import { AboutPage } from '../pages/AboutPage';

createRoot(document.getElementById('root')!).render(
  <PageShell>
    <Layout>
      <AboutPage />
    </Layout>
  </PageShell>
);
