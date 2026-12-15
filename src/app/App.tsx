import { BrowserRouter, Route, Routes } from 'react-router';
import { Layout } from '../components/layout/Layout';
import { pages } from '../data/pages';
import { ContentPage } from '../pages/ContentPage';
import { Home } from '../pages/Home';
import { NotFound } from '../pages/NotFound';
import { ToolPage } from '../pages/ToolPage';
import { RegionProvider } from './region';

export function App() {
  return (
    <RegionProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            {pages.map(({ slug }) => (
              <Route key={slug} path={slug} element={<ContentPage slug={slug} />} />
            ))}
            <Route path=":slug" element={<ToolPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </RegionProvider>
  );
}
