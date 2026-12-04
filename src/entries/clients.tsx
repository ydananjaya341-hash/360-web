import { createRoot } from 'react-dom/client';
import '../index.css';
import { PageShell } from '../components/PageShell';
import { Layout } from '../components/Layout';
import { ClientsPage } from '../pages/ClientsPage';

createRoot(document.getElementById('root')!).render(
  <PageShell>
    <Layout>
      <ClientsPage />
    </Layout>
  </PageShell>
);
