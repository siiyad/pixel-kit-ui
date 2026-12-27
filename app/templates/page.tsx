import LibraryView from '@/components/LibraryView';

export const metadata = {
  title: 'Websites & Templates',
  description: 'Browse modular responsive website templates synced from pixel-kit-factory.',
};

export default function TemplatesPage() {
  return <LibraryView initialFilter="websites" />;
}
