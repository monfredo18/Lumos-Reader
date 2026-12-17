import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from '@/components/layout/AppShell';
import LoginPage from '@/features/auth/LoginPage';
import { RequireAdmin, RequireAuth } from '@/features/auth/guards';
import ProfilePage from '@/features/profile/ProfilePage';
import AddBookPage from '@/features/library/AddBookPage';
import LibraryPage from '@/features/library/LibraryPage';
import CollectionsPage from '@/features/collections/CollectionsPage';
import StatsPage from '@/features/stats/StatsPage';
import ReaderPage from '@/features/reader/ReaderPage';
import NotesPage from '@/features/notes/NotesPage';
import ReadingNowPage from '@/features/library/ReadingNowPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/biblioteca" element={<LibraryPage />} />
          <Route path="/lendo" element={<ReadingNowPage />} />
          <Route path="/notas" element={<NotesPage />} />
          <Route path="/colecoes" element={<CollectionsPage />} />
          <Route path="/estatisticas" element={<StatsPage />} />
          <Route path="/livro/:id" element={<ReaderPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route element={<RequireAdmin />}>
            <Route path="/livros/novo" element={<AddBookPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/biblioteca" replace />} />
    </Routes>
  );
}
