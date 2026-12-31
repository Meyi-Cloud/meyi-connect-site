import StructuredData from '@/components/StructuredData';
import Header from '@/components/Header';
import Story from '@/components/story/Story';
import ProductTour from '@/components/sections/ProductTour';
import RoiCalculator from '@/components/sections/RoiCalculator';
import UseCases from '@/components/sections/UseCases';
import { Access, Credentials, CustomerLogos, Faq, FinalCta, Footer, Integrations, Pricing } from '@/components/sections/StaticSections';

// Page order: the night-shift story first, then proof (customers, access, tour), then the decision
// tools (use cases, integrations, ROI, pricing, FAQ), then credentials and the final call to action.
export default function Home() {
  return (
    <>
      <a className="skip" href="#access">Skip the 3D story</a>
      <StructuredData />
      <Header />
      <main id="main">
        <Story />
        <CustomerLogos />
        <Access />
        <ProductTour />
        <UseCases />
        <Integrations />
        <RoiCalculator />
        <Pricing />
        <Faq />
        <Credentials />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
