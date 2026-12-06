import React from 'react';
import { PageMeta } from '../components/PageMeta';
import {
  HeroSection,
  WhoWeAreSection,
  EcosystemSection,
  WhyChooseUsSection,
  WorkflowSection,
  ClientsSection,
  FeedbacksSection,
} from '../components/HomeSections';
import { EnquirySection } from '../components/EnquirySection';

import { useCms } from '../context/CmsContext';
import { sanitizeSafeUrl } from '../utils/cmsHelpers';

export const HomePage: React.FC = () => {
  const { cms } = useCms();
  const heroIntro =
    cms.settings.homeHero.introParagraph ||
    'We provide end-to-end management solutions that empower your people, streamline your operations and drive sustainable growth.';
  const heroImage =
    sanitizeSafeUrl(cms.settings.homeHero.heroImageUrl) ||
    '/assets/logo/Crimson_Gallery_of_Light__1__5e7c4d74.png';

  return (
    <>
      <PageMeta
        title="360 Management | Solutions Beyond Boundaries"
        description={heroIntro}
        canonicalPath="/"
        ogImage={heroImage}
        seo={{
          metaDescription: heroIntro,
          ogDescription: heroIntro,
          ogImageUrl: heroImage,
        }}
      />
      <HeroSection />
      <WhoWeAreSection />
      <EcosystemSection />
      <WhyChooseUsSection />
      <WorkflowSection />
      <ClientsSection />
      <FeedbacksSection />
      <EnquirySection />
    </>
  );
};
