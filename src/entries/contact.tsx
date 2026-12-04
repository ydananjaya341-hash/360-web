import { createRoot } from 'react-dom/client';
import '../index.css';
import { PageShell } from '../components/PageShell';
import { Layout } from '../components/Layout';
import { ContactPage } from '../pages/ContactPage';

createRoot(document.getElementById('root')!).render(
  <PageShell>
    <Layout>
      <ContactPage />
    </Layout>
  </PageShell>
);
