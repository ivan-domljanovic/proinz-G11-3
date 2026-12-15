import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { dohvatiIzlete } from "../services/izletiApi.js";
import { dohvatiRezervacije, otkaziRezervaciju, PotrebnaPrijava, izmijeniRezervaciju} from "../services/rezervacijeApi.js";
import { cijenaFormat, datumFormat, prikaziTrajanje } from "../utils/formatiranje.js";

const statusi = {
    POTVRDENO: "Potvrđeno",
    ZAHTJEV: "Na listi čekanja",
    OTKAZANO: "Otkazano",
    REALIZIRANO: "Realizirano",
};

export default function MojeRezervacije() {
    const [rezervacije, setRezervacije] = useState([]);
    const [ucitavanje, setUcitavanje] = useState(true);
    const [greska, setGreska] = useState("");
    const [prijava, setPrijava] = useState(false);
    const [pokusaj, setPokusaj] = useState(0);
    const [otkazivanje, setOtkazivanje] = useState(null);
    const [greskaOtkazivanja, setGreskaOtkazivanja] = useState(null);
    const [obavijest, setObavijest] = useState("");
    const [uredivanje, setUredivanje] = useState(null);
    const [spremanje, setSpremanje] = useState(false);
    const [greskaIzmjene, setGreskaIzmjene] = useState(null);
    const zauzeto = useRef(false);

    async function otkazi(id) {
        if (zauzeto.current) return;
        zauzeto.current = true;
        setOtkazivanje(id);
        setGreskaOtkazivanja(null);
        setObavijest("");
        try {
            await otkaziRezervaciju(id);
            setRezervacije((prethodne) => prethodne.map((r) => r.id === id ? { ...r, status: "OTKAZANO" } : r));
            setObavijest(`Rezervacija #${id} je otkazana.`);
            setPokusaj((p) => p + 1);
        } catch (error) {
            setGreskaOtkazivanja({ id, poruka: error.message, prijava: error instanceof PotrebnaPrijava || error.provjeraPrijave === true });
        } finally {
            zauzeto.current = false;
            setOtkazivanje(null);
        }
    }

    function zapocniUredivanje(r) {
        setUredivanje({
            id: r.id,
            brojMjesta: String(r.brojMjesta),
            dodatneUslugeId: (r.dodatneUsluge ?? []).map(({ id }) => id),
        });
        setGreskaIzmjene(null);
        setObavijest("");
    }

    function promijeniUslugu(id, odabrana) {
        setUredivanje((prethodno) => ({
            ...prethodno,
            dodatneUslugeId: odabrana
                ? [...prethodno.dodatneUslugeId, id]
                : prethodno.dodatneUslugeId.filter((uslugaId) => uslugaId !== id),
        }));
    }

    function odustaniOdUredivanja(){
        setUredivanje(null);
        setGreskaIzmjene(null);

    }

    async function spremiIzmjenu(r) {
        //provjeri broj mjesta
        const broj=Number(uredivanje.brojMjesta);
        if (!Number.isInteger(broj) || broj<1){
            setGreskaIzmjene({id: r.id, poruka: "Unesite cijeli broj veći od 0." });
            return;
        }

        //zaključaj i kreni mijenjat 
        if (zauzeto.current) return;
        zauzeto.current = true;
        setSpremanje(true);
        setGreskaIzmjene(null);
        setObavijest("");


         try {
            //obavijesti backend da si zamijenio rezervaciju
            const nova=await izmijeniRezervaciju(r.id, {
                terminId: r.termin.id, //termin ostaje isti
                brojMjesta: broj, // novi broj iz dijela 1
                dodatneUslugeId: uredivanje.dodatneUslugeId,
            });

            //azuriras popis i saljes korisniku
            setRezervacije((prethodne) => prethodne.map((x) =>
                x.id === r.id ? { ...nova, izlet: nova.izlet ?? x.izlet } : x
            ));
            setObavijest(
                nova.status==="ZAHTJEV"
                    ? `Rezervacija #${r.id} je izmijenjena, ali nema dovoljno slobodnih mjesta pa je na listi čekanja.`
                    : `Rezervacija #${r.id} je izmijenjena.`,
            );
            setUredivanje(null);

        } catch (error) {
            setGreskaIzmjene({ id: r.id, poruka: error.message, prijava: error instanceof PotrebnaPrijava || error.provjeraPrijave === true });
        } finally {
            zauzeto.current=false;
            setSpremanje(false);
        }

        
    }

    useEffect(() => {
        const controller = new AbortController();
        setUcitavanje(true);
        setGreska("");
        setPrijava(false);
        dohvatiRezervacije(controller.signal).then(async (podaci) => {
            if (podaci.some((r) => !r.izlet && r.termin?.id != null)) {
                const izleti = await dohvatiIzlete({}, controller.signal).catch(() => []);
                const izletiPoTerminu = new Map(izleti.flatMap((izlet) =>
                    (izlet.termini ?? []).map(({ id }) => [id, izlet])
                ));
                podaci = podaci.map((r) => ({
                    ...r,
                    izlet: r.izlet ?? izletiPoTerminu.get(r.termin?.id),
                }));
            }
            if (!controller.signal.aborted) setRezervacije(podaci);
        }).catch((error) => {
            if (!controller.signal.aborted) {
                setGreska(error.message);
                setPrijava(error instanceof PotrebnaPrijava || error.provjeraPrijave === true);
            }
        }).finally(() => {
            if (!controller.signal.aborted) setUcitavanje(false);
        });
        return () => controller.abort();
    }, [pokusaj, dohvatiRezervacije]);

    return <section className="moje-rezervacije">
        <header className="naslov-ponude">
            <div>
                <p className="nadnaslov">VAŠI DOŽIVLJAJI</p>
                <h1>Moje rezervacije</h1>
            </div>
            <div className="kontrole-ponude">
                <Link className="gumb-natrag" to="/?prikaz=karta">Otvori kartu izleta</Link>
                <button type="button" className="gumb-natrag" disabled={ucitavanje || otkazivanje !== null} onClick={() => setPokusaj((p) => p + 1)}>Osvježi status</button>
            </div>
        </header>
        {obavijest && <p role="status">{obavijest}</p>}
        {ucitavanje ? <p className="poruka" role="status">Učitavanje rezervacija...</p>
            : greska ? <div className="poruka greska" role="alert">
                <p>{prijava ? "Prijavite se kako bi vidjeli rezervacije" : greska}</p>
                {prijava &&
                    (
                        <Link className="gumb-prijava-rezervacije" to="/login">
                            Prijavi se
                            <span aria-hidden="true">→</span>
                        </Link>
                    )
                }
            </div>
            : rezervacije.length === 0 ? <div className="poruka">
                <p>Još nemate rezervacija. Pronađite svoj sljedeći izlet.</p>
                <Link to="/">Pregledaj izlete →</Link>
            </div>
            : <ul className="popis-rezervacija">
                {[...rezervacije].sort((a, b) => b.id - a.id).map((r) => {
                    const vrijemeTermina = r.termin?.datumVrijeme;
                    const datum = vrijemeTermina ? new Date(vrijemeTermina) : null;
                    const usluge = new Map((r.dodatneUsluge ?? []).map((usluga) => [usluga.id, usluga]));
                    for (const usluga of r.izlet?.dodatneUsluge ?? []) {
                        usluge.set(usluga.id, usluga);
                    }
                    return <li className="kartica" key={r.id}>
                        <div className="kartica-vrh">
                            <h2>Rezervacija #{r.id}</h2>
                            <span className={`status ${r.status === "POTVRDENO" ? "slobodno" : r.status === "ZAHTJEV" ? "malo-mjesta" : "prosao"}`}>{statusi[r.status] ?? r.status}</span>
                        </div>
                        <dl className="podaci">
                            <div><dt>Izlet</dt><dd>{r.izlet?.id != null
                                ? <Link className="rezervacija-izlet" to={`/izleti/${r.izlet.id}`}>{r.izlet.naziv}</Link>
                                : "Nije naveden"}</dd></div>
                            <div><dt>Termin</dt><dd>{datum && !Number.isNaN(datum.getTime())
                                ? <time dateTime={vrijemeTermina}>{datumFormat.format(datum)}</time>
                                : "Nije naveden"}</dd></div>
                            <div><dt>Trajanje</dt><dd>{prikaziTrajanje(r.termin?.trajanjeMinuta)}</dd></div>
                            <div><dt>Mjesto polaska</dt><dd>{r.termin?.mjestoPolaska || "Nije navedeno"}</dd></div>
                            <div><dt>Broj ljudi</dt><dd>{uredivanje?.id === r.id ? <input 
                                            type="number"
                                            min="1"
                                            className="polje-broj-ljudi"
                                            value={uredivanje.brojMjesta}
                                            onChange={(e) => setUredivanje({ ...uredivanje, brojMjesta: e.target.value })}
                                            disabled={spremanje}
                            /> : r.brojMjesta}</dd></div>
                            <div><dt>Cijena izleta po osobi</dt><dd>{r.termin?.cijena == null ? "Na upit" : cijenaFormat.format(r.termin.cijena)}</dd></div>
                            {uredivanje?.id !== r.id && (
                                <div><dt>Dodatne usluge</dt><dd>{r.dodatneUsluge?.length
                                    ? r.dodatneUsluge.map((u) => u.naziv).join(", ")
                                    : "Bez dodatnih usluga"}</dd></div>
                            )}
                        </dl>
                        {uredivanje?.id === r.id && (
                            <fieldset className="rezervacija-usluge" disabled={spremanje}>
                                <legend>Dodatne usluge</legend>
                                {usluge.size === 0 && (
                                    <p>{r.izlet
                                        ? "Za ovaj izlet nema dodatnih usluga."
                                        : "Dostupne usluge za ovaj izlet nisu učitane."}</p>
                                )}
                                {[...usluge.values()].map(({ id, naziv, cijena }) => (
                                    <label key={id}>
                                        <input type="checkbox" checked={uredivanje.dodatneUslugeId.includes(id)}
                                               onChange={(e) => promijeniUslugu(id, e.target.checked)} />
                                        {naziv}{cijena != null && ` · ${cijenaFormat.format(cijena)}`}
                                    </label>
                                ))}
                            </fieldset>
                        )}
                        {r.status === "ZAHTJEV" && <p className="opis">Kad se oslobode mjesta, rezervacija se može automatski potvrditi. Osvježite status za provjeru.</p>}
                        {["POTVRDENO", "ZAHTJEV"].includes(r.status) && (uredivanje?.id===r.id ?
                        <div className="rezervacija-gumbi">
                                    <button
                                        type="button"
                                        className="gumb-spremi-izmjenu"
                                        disabled={spremanje}
                                        onClick={()=>spremiIzmjenu(r)}
                                    >{spremanje ? "Spremanje..." : "Spremi"}</button>
                                    <button
                                        type="button"
                                        className="gumb-sporedni"
                                        disabled={spremanje}
                                        onClick={()=>odustaniOdUredivanja(r)}
                                    >Odustani</button>
                                </div>
                        : <div className="rezervacija-gumbi">
                                    <button
                                        type="button"
                                         className="gumb-sporedni"
                                        disabled={otkazivanje !== null || uredivanje !== null}
                                        onClick={()=>zapocniUredivanje(r)}
                                    >Uredi</button>
                                    <button
                                        type="button"
                                        className="gumb-otkazi-rezervaciju"
                                        disabled={otkazivanje !== null || uredivanje !== null}
                                        onClick={() => otkazi(r.id)}
                                        aria-label={`Otkaži rezervaciju #${r.id}`}
                                    >{otkazivanje === r.id ? "Otkazivanje..." : "Otkaži rezervaciju"}</button>
                            </div>
                        )}
                        {greskaIzmjene?.id === r.id && <div role="alert">
                            <p>{greskaIzmjene.poruka}</p>
                            {greskaIzmjene.prijava && <Link to="/login">Idi na prijavu →</Link>}
                        </div>}
                        {greskaOtkazivanja?.id === r.id && <div role="alert">
                            <p>{greskaOtkazivanja.poruka}</p>
                            {greskaOtkazivanja.prijava && <Link to="/login">Idi na prijavu →</Link>}
                        </div>}
                    </li>;
                })}
            </ul>}
    </section>;
}
