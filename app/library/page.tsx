import LibraryView from '@/components/LibraryView';

export const metadata = {
  title: 'Library',
  description: 'Unified catalog of live React components, WebGL2 shaders, and responsive website templates.',
};

export default function LibraryPage() {
  return <LibraryView initialFilter="all" />;
}
