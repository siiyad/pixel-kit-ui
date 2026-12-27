import LibraryView from '@/components/LibraryView';

export const metadata = {
  title: 'Components',
  description: 'Browse verified animated React components synced from pixel-kit-factory.',
};

export default function ComponentsPage() {
  return <LibraryView initialFilter="all" />;
}
