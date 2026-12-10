import {useEffect, useRef} from "react";
import TerminiIzleta from "./TerminiIzleta";
import PregledRezervacije from "./PregledRezervacije.jsx";
import {cijenaFormat} from "../utils/formatiranje";
import RecenzijeIzleta from "./RecenzijeIzleta.jsx";

export default function DetaljiIzleta({izlet, onNatrag}){
    const atrakcije = izlet.atrakcije ?? [];
    const dodatneUsluge = izlet.dodatneUsluge ?? [];
    const naslovRef = useRef(null);
    const rezervacijaRef = useRef(null);

    useEffect(()=>{
        naslovRef.current?.focus();
    },[izlet.id]);

    return(
        <section className="detalji-izleta">
            <button
                type="button"
                className="gumb-natrag"
                onClick={onNatrag}> ← Natrag na ponudu
            </button>
            <header className="detalji-zaglavlje">
                <span className="kategorija">
                    {izlet.kategorijaAktivnosti}
                </span>
                <h2
                    id="naslov-detalja"
                    ref={naslovRef}
                    tabIndex={-1}>
                    {izlet.naziv}
                </h2>
                <p className="detalji-lokacija">
                    Lokacija: {izlet.lokacija || "Nije navedena"}
                </p>
            </header>

            <nav className="detalji-navigacija" aria-label="Dijelovi stranice izleta">
                <a href="#o-izletu">O izletu</a>
                <a href="#atrakcije">Atrakcije</a>
                <a href="#uskuge">Usluge</a>
                <a href="#recenzije">Recenzije</a>
            </nav>

            <div className="detalji-raspored">
                <div className="detalji-sadrzaj">
                    <section className="detalji-blok" id="o-izletu">
                        <h3>O izletu</h3>
                        <p className="detalji-opis">
                            {izlet.opis || "Opis jos nije dostupan."}
                        </p>
                    </section>

                    <section className="detalji-blok" id="atrakcije">
                        <h3>Što ćemo posjetiti</h3>
                        {atrakcije.length === 0 ? (
                            <p>Atrakcije još nisu navedene</p>
                        ) : (
                            <ul className="detalji-popis">
                                {atrakcije.map((atrakcija) =>(
                                    <li key = {atrakcija.id}>
                                        <h4>{atrakcija.naziv}</h4>
                                        <p>
                                            {atrakcija.opis || "Opis nije naveden."}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )
                        }
                    </section>

                    <section className="detalji-blok" id="usluge">
                        <h3>Dodatne usluge</h3>

                        {dodatneUsluge.length === 0 ? (
                            <p>Za ovaj izlet nema dodatnih usluga.</p>
                        ) : (
                            <ul className="detalji-popis">
                                {dodatneUsluge.map((usluga) => (
                                    <li key={usluga.id}>
                                        <div className="usluga-zaglavlje">
                                            <h4>{usluga.naziv}</h4>
                                            <span className="usluga-cijena">
                                                {usluga.cijena == null
                                                    ? "Cijena na upit"
                                                    : cijenaFormat.format(
                                                        usluga.cijena
                                                    )}
                                            </span>
                                        </div>

                                        {usluga.opis && (
                                            <p>{usluga.opis}</p>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                    <RecenzijeIzleta izletId={izlet.id}/>
                </div>

                <aside className="detalji-rezervacija">
                    <div className="detalji-termini">
                        <TerminiIzleta
                            key = {izlet.id}
                            terminiIzleta = {izlet.termini ?? []}
                        />
                    </div>
                    <button type="button" className="gumb-detalji" onClick={() => rezervacijaRef.current.showModal()}>
                        Rezerviraj termin
                    </button>
                </aside>
            </div>
            <PregledRezervacije key={izlet.id} izlet={izlet} dialogRef={rezervacijaRef} />
        </section>
    );
}
