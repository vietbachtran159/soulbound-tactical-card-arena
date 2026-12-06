import { Navigate, Route, Routes } from 'react-router-dom';
import { NavShell } from './components/NavShell';
import { Home } from './pages/Home';
import { Auth } from './pages/Auth';
import { CharacterSelect } from './pages/CharacterSelect';
import { Team } from './pages/Team';
import { Deck } from './pages/Deck';
import { Battle } from './pages/Battle';
import { CollectionCharacters } from './pages/CollectionCharacters';
import { CollectionCards } from './pages/CollectionCards';
import { History } from './pages/History';
import { Rules } from './pages/Rules';
import { Modes } from './pages/Modes';
import { Admin } from './pages/Admin';

export default function App() {
  return (
    <Routes>
      <Route element={<NavShell />}>
        <Route path="/" element={<Home />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/characters/select" element={<CharacterSelect />} />
        <Route path="/team" element={<Team />} />
        <Route path="/deck" element={<Deck />} />
        <Route path="/collection/characters" element={<CollectionCharacters />} />
        <Route path="/collection/cards" element={<CollectionCards />} />
        <Route path="/history" element={<History />} />
        <Route path="/rules" element={<Rules />} />
        <Route path="/modes" element={<Modes />} />
        <Route path="/admin" element={<Admin />} />
      </Route>
      <Route path="/battle" element={<Battle />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
