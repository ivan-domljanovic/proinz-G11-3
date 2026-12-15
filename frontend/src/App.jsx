//raspored stranice
import "./App.css";
import PonudaIzleta from "./pages/PonudaIzleta"
import Zaglavlje from "./components/Zaglavlje.jsx";
import { Routes, Route, Link, Navigate} from "react-router"
import StranicaIzleta from "./pages/StranicaIzleta.jsx";
import Prijava from "./pages/Prijava"
import MojeRezervacije from "./pages/MojeRezervacije.jsx";
import AdminIzleti from "./pages/AdminIzleti"
import AdminKorisnici from "./pages/AdminKorisnici.jsx";
import AdminResursi from "./pages/AdminResursi.jsx";
import AdminStatistika from "./pages/AdminStatistika.jsx";
import MojRacun from "./pages/MojRacun.jsx";


export default function App() {

    return (
        <>
        <Zaglavlje />

        <main className="kontejner">
            <Routes>
                <Route
                    path="/"
                    element={<PonudaIzleta/>}
                />
                <Route
                    path="/izleti/:id"
                    element={<StranicaIzleta/>}
                />

                <Route path="/login" element={<Prijava />} />
                <Route path="/moj-racun" element={<MojRacun />}>
                    <Route index element={<p className="poruka">Pregled – uskoro.</p>} />
                    <Route path="rezervacije" element={<MojeRezervacije />} />
                    <Route path="recenzije" element={<p className="poruka">Recenzije – uskoro.</p>} />
                    <Route path="kalendar" element={<p className="poruka">Kalendar – uskoro.</p>} />
                    <Route path="profil" element={<p className="poruka">Profil – uskoro.</p>} />
                </Route>
                <Route path="/moje-rezervacije" element={<Navigate to="/moj-racun/rezervacije" replace />} />
                <Route
                path="*"
                element={
                <section className="poruka">
                    <h2>Stranica nije pronadena.</h2>
                    <Link to="/">Natrag na ponudu</Link>
                </section>
                }
                />
                <Route
                    path="/administracija/izleti"
                    element={<AdminIzleti key="administracija" />}
                />
                <Route
                    path="/administracija/korisnici"
                    element={<AdminKorisnici />}
                />
                <Route
                    path="/administracija/resursi"
                    element={<AdminResursi />}
                />
                <Route path="/administracija/statistika" element={<AdminStatistika />} />
                <Route path="/organizator/izleti" element={<AdminIzleti key="organizator" organizator />} />
                <Route path="/organizator/statistika" element={<AdminStatistika key="organizator" organizator />} />
            </Routes>
        </main>

        <footer className="podnozje">
            <div className="kontejner">
            Projekt G11-3 · Upravljanje izletima i turističkim aktivnostima
            </div>
        </footer>
        </>
    );
}

