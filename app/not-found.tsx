import { SearchBar } from '../components/SearchBar.tsx';

export default function NotFound() {
  return (
    <>
      <SearchBar />
      <main className="ground quiet">
        <div className="wrap">
          <h1>없는 화면이에요</h1>
          <p className="lead">위에서 장소 이름으로 찾아 주세요.</p>
        </div>
      </main>
    </>
  );
}
