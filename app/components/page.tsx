import Browse from '@/components/Browse';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'Components',
  description: 'Browse verified animated React components synced from pixel-kit-factory.',
};

export default function ComponentsPage() {
  return (
    <>
      <Browse />
      <Footer />
    </>
  );
}
