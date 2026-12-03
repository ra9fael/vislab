import { CardWall } from './components/CardWall';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { IndexList } from './components/IndexList';
import { PathNote } from './components/PathNote';
import { Toolbar } from './components/Toolbar';
import { useEntriesFilter } from './hooks/useEntriesFilter';
import { indexEntries } from './registry';

export function App() {
  const filter = useEntriesFilter();

  return (
    <>
      <Header />
      <main className="wrap">
        <Hero total={indexEntries.length} />
        <Toolbar filter={filter} />
        <CardWall
          id="demos"
          title="交互演示"
          unit="个"
          kind="demo"
          entries={filter.groups.demo}
          onClearFilters={filter.clearTag}
        />
        <CardWall
          id="tutorials"
          title="教程"
          unit="篇"
          kind="tutorial"
          entries={filter.groups.tutorial}
          onClearFilters={filter.clearTag}
        />
        {/* note 是后加的第三类：没有内容时整段不渲染，免得首页多一个空分组 */}
        {filter.groups.note.length > 0 && (
          <CardWall
            id="notes"
            title="文章与记录"
            unit="篇"
            kind="note"
            entries={filter.groups.note}
            onClearFilters={filter.clearTag}
          />
        )}
        <IndexList entries={filter.indexList} onClearFilters={filter.clearTag} />
        <PathNote />
      </main>
      <Footer />
    </>
  );
}
