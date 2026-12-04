import { createRoot } from 'react-dom/client';
import '../index.css';
import { PageShell } from '../components/PageShell';
import { Layout } from '../components/Layout';
import { HomePage } from '../pages/HomePage';

createRoot(document.getElementById('root')!).render(
  <PageShell>
    <Layout>
      <HomePage />
    </Layout>
  </PageShell>
);
