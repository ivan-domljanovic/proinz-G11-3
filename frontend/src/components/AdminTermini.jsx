import {useEffect, useRef, useState} from "react";
import { dohvatiTermineZaUpravljanje, spremiTermin, obrisiTermin } from "../services/adminIzletiApi.js";
import {cijenaFormat, datumFormat} from "../utils/formatiranje"


const prazanTermin = {
    datumVrijeme: "",
    mjestoPolaska: "",
    cijena: "",
    kapacitet: "",
    slobodnaMjesta: "",
    trajanjeMinuta: "",
};

export default function AdminTermini({izletId}){
    const [termini, setTermini] = useState([]);
    const [obrazac, setObrazac] = useState({ ...prazanTermin });
    const [uredivaniId, setUredivaniId] = useState(null);
    const [otvorenObrazac, setOtvorenObrazac] = useState(false);
    const [ucitavanje, setUcitavanje] = useState(true);
    const [spremanje, setSpremanje] = useState(false);
    const [greska, setGreska] = useState("");
    const [poruka, setPoruka] = useState("");
    const [pokusaj, setPokusaj] = useState(0);
    const [spreman, setSpreman] = useState(false);
    const zakljucano = useRef(false);

    useEffect(()=>{
        const controller = new AbortController();

        async function ucitaj(){
            setUcitavanje(true);

            try {
                const podaci = await dohvatiTermineZaUpravljanje(izletId, controller.signal);
                if(!controller.signal.aborted) {
                    setTermini(podaci);
                    setSpreman(true);
                }
            } catch(error){
                if(!controller.signal.aborted){
                    setGreska(error.message);
                }
            } finally {
                if(!controller.signal.aborted){
                    setUcitavanje(false);
                }
            }
        }
        ucitaj();
        return ()=> controller.abort();
    }, [izletId, pokusaj]);

    function promijeniPolje(event) {
        const { name, value } = event.target;

        setObrazac((prethodni) => ({
            ...prethodni,
            [name]: value,
        }));
    }

    function dodajNoviTermin() {
        setUredivaniId(null);
        setObrazac({ ...prazanTermin });
        setOtvorenObrazac(true);
        setGreska("");
        setPoruka("");
    }

    function urediTermin(termin) {
        setUredivaniId(termin.id);
        setObrazac({
            ...prazanTermin,
            datumVrijeme: termin.datumVrijeme ?? "",
            mjestoPolaska: termin.mjestoPolaska ?? "",
            cijena: termin.cijena ?? "",
            kapacitet: termin.kapacitet ?? "",
            slobodnaMjesta: termin.brojSlobodnihMjesta ?? "",
            trajanjeMinuta: termin.trajanjeMinuta ?? "",
        });
        setOtvorenObrazac(true);
        setGreska("");
        setPoruka("");
    }

    async function spremi(event) {
        event.preventDefault();

        if (zakljucano.current) return;

        if (!obrazac.datumVrijeme || !obrazac.mjestoPolaska.trim()) {
            setGreska("Popunite sva polja.");
            return;
        }

        const cijena = Number(obrazac.cijena);
        const kapacitet = Number(obrazac.kapacitet);
        const trajanje = Number(obrazac.trajanjeMinuta);

        if (
            obrazac.cijena === "" ||
            !Number.isFinite(cijena) ||
            cijena <= 0 ||
            obrazac.kapacitet === "" ||
            !Number.isSafeInteger(kapacitet) ||
            kapacitet < 1 ||
            obrazac.trajanjeMinuta === "" ||
            !Number.isSafeInteger(trajanje) ||
            trajanje < 0
        ) {
            setGreska("Provjerite cijenu, kapacitet i trajanje.");
            return;
        }

        const podaci = {
            datumVrijeme: obrazac.datumVrijeme,
            mjestoPolaska: obrazac.mjestoPolaska.trim(),
            cijena,
            kapacitet,
            trajanjeMinuta: trajanje,
            potrebanBrojVodica: 0,
        };

        if (uredivaniId == null) podaci.izletId = izletId;

        zakljucano.current = true;
        setSpremanje(true);
        setGreska("");
        setPoruka("");

        try {
            const spremljeni = await spremiTermin(uredivaniId, podaci);

            setTermini((prethodni) => [
                spremljeni,
                ...prethodni.filter(({ id }) => id !== spremljeni.id),
            ]);
            setObrazac((prethodni) => ({ ...prethodni, slobodnaMjesta: spremljeni.brojSlobodnihMjesta }));
            setPoruka("Termin je spremljen.");
            setUredivaniId(spremljeni.id);
        } catch (error) {
            setGreska(error.message);
        } finally {
            zakljucano.current = false;
            setSpremanje(false);
        }
    }

    async function izbrisiTermin(termin) {
        if (zakljucano.current) return;

        if (!window.confirm("Želite li obrisati ovaj termin?")) {
            return;
        }

        zakljucano.current = true;
        setSpremanje(true);
        setGreska("");
        setPoruka("");

        try {
            await obrisiTermin(termin.id);

            setTermini((prethodni) =>
                prethodni.filter((item) => item.id !== termin.id)
            );

            if (uredivaniId === termin.id) {
                setOtvorenObrazac(false);
            }

            setPoruka("Termin je obrisan.");
        } catch (error) {
            setGreska(error.message);
        } finally {
            zakljucano.current = false;
            setSpremanje(false);
        }
    }

    return (
        <section className="admin-termini">
            {!otvorenObrazac && (
                <header className="admin-akcije">
                    <h2>Popis termina</h2>
                    <button className="admin-gumb" type="button"
                            disabled={!spreman || ucitavanje || spremanje} onClick={dodajNoviTermin}>
                        + Dodaj termin
                    </button>
                    <button className="gumb-natrag" type="button" disabled={ucitavanje || spremanje}
                            onClick={() => {
                                setGreska("");
                                setPokusaj((broj) => broj + 1);
                            }}>
                        Osvježi
                    </button>
                </header>
            )}

            {greska && (
                <p className="poruka greska" role="alert">
                    {greska}
                </p>
            )}

            {poruka && (
                <p className="poruka" role="status">
                    {poruka}
                </p>
            )}

            {otvorenObrazac && (
                <form className="admin-obrazac kartica" onSubmit={spremi}>
                    <h3>
                        {uredivaniId == null
                            ? "Novi termin"
                            : `Uredi termin #${uredivaniId}`}
                    </h3>

                    <fieldset className="admin-polja" disabled={spremanje}>
                        <label>
                            Datum i vrijeme
                            <input
                                required
                                type="datetime-local"
                                step="any"
                                name="datumVrijeme"
                                value={obrazac.datumVrijeme}
                                onChange={promijeniPolje}
                            />
                        </label>

                        <label>
                            Mjesto polaska
                            <input
                                required
                                name="mjestoPolaska"
                                value={obrazac.mjestoPolaska}
                                onChange={promijeniPolje}
                            />
                        </label>

                        <label>
                            Cijena po osobi (€)
                            <input
                                required
                                type="number"
                                min="0.01"
                                step="0.01"
                                name="cijena"
                                value={obrazac.cijena}
                                onChange={promijeniPolje}
                            />
                        </label>

                        <label>
                            Ukupan kapacitet
                            <input
                                required
                                type="number"
                                min="1"
                                step="1"
                                name="kapacitet"
                                value={obrazac.kapacitet}
                                onChange={promijeniPolje}
                            />
                        </label>

                        <label>
                            Slobodna mjesta
                            <input className="admin-zakljucano-polje" type="number" readOnly value={obrazac.slobodnaMjesta} />
                        </label>

                        <label>
                            Trajanje u minutama
                            <input
                                required
                                type="number"
                                min="0"
                                step="1"
                                name="trajanjeMinuta"
                                value={obrazac.trajanjeMinuta}
                                onChange={promijeniPolje}
                            />
                        </label>

                        <div className="admin-akcije">
                            <button className="admin-gumb" type="submit">
                                {spremanje ? "Spremanje..." : "Spremi termin"}
                            </button>

                            <button
                                className="gumb-natrag"
                                type="button"
                                onClick={() => setOtvorenObrazac(false)}
                            >
                                Natrag na termine
                            </button>
                        </div>
                    </fieldset>
                </form>
            )}

            {!otvorenObrazac && (ucitavanje ? (
                <p role="status">Učitavanje termina...</p>
            ) : termini.length === 0 ? (
                <p>Izlet još nema termina.</p>
            ) : (
                <div className="admin-popis">
                    {[...termini]
                        .sort((a, b) =>
                            new Date(a.datumVrijeme) -
                            new Date(b.datumVrijeme)
                        )
                        .map((termin) => (
                            <article className="kartica" key={termin.id}>
                                <h4>
                                    {datumFormat.format(
                                        new Date(termin.datumVrijeme)
                                    )}
                                </h4>

                                <dl className="podaci">
                                    <div>
                                        <dt>Polazak</dt>
                                        <dd>{termin.mjestoPolaska}</dd>
                                    </div>
                                    <div>
                                        <dt>Cijena po osobi</dt>
                                        <dd>
                                            {termin.cijena == null
                                                ? "Nije navedena"
                                                : cijenaFormat.format(termin.cijena)}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt>Trajanje</dt>
                                        <dd>{termin.trajanjeMinuta} min</dd>
                                    </div>
                                    <div>
                                        <dt>Slobodna mjesta / kapacitet</dt>
                                        <dd>
                                            {termin.brojSlobodnihMjesta}
                                            {" / "}
                                            {termin.kapacitet}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="admin-akcije">
                                    <button
                                        type="button"
                                        className="gumb-natrag"
                                        disabled={!spreman || spremanje}
                                        onClick={() => urediTermin(termin)}
                                    >
                                        Uredi termin
                                    </button>

                                    <button
                                        type="button"
                                        className="admin-obrisi"
                                        disabled={spremanje}
                                        onClick={() => izbrisiTermin(termin)}
                                    >
                                        Obriši termin
                                    </button>
                                </div>
                            </article>
                        ))}
                </div>
            ))}
        </section>
    );
}
