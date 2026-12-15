import ResursiTermina from "./ResursiTermina";
import {useEffect, useId, useRef, useState} from "react";
import {
    dohvatiTermineZaUpravljanje, dohvatiVodice, spremiTermin, obrisiTermin,
} from "../services/adminIzletiApi.js";
import {cijenaFormat, datumFormat} from "../utils/formatiranje"


const prazanTermin = {
    datumVrijeme: "",
    mjestoPolaska: "",
    cijena: "",
    kapacitet: "",
    slobodnaMjesta: "",
    trajanjeMinuta: "",
    potrebanBrojVodica: "",
};

function nazivVodica({ ime, prezime }) {
    return `${ime} ${prezime}`;
}

function upozorenjaTermina(termin, datum) {
    const nedostaje = [
        [datum == null, "datum i vrijeme"],
        [!termin.mjestoPolaska?.trim(), "mjesto polaska"],
        [termin.cijena == null, "cijena"],
        [termin.trajanjeMinuta == null, "trajanje"],
        [termin.kapacitet == null, "kapacitet"],
        [termin.potrebanBrojVodica == null, "potreban broj vodiča"],
    ].filter(([prazno]) => prazno).map(([, naziv]) => naziv);
    const potrebanBroj = termin.potrebanBrojVodica;
    const brojVodica = termin.vodici?.length;
    const upozorenja = [];

    if (nedostaje.length) upozorenja.push(`Nedostaje: ${nedostaje.join(", ")}.`);
    if (brojVodica === 0 && potrebanBroj !== 0) {
        upozorenja.push("Vodič još nije dodijeljen.");
    } else if (potrebanBroj != null && brojVodica < potrebanBroj) {
        upozorenja.push(`Nedostaje još vodiča: ${potrebanBroj - brojVodica}.`);
    }
    return upozorenja.join(" ");
}

export default function AdminTermini({izletId, organizator = false}){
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
    const [vodici, setVodici] = useState([]);
    const [odabraniVodic, setOdabraniVodic] = useState("");
    const [ponudeniVodici, setPonudeniVodici] = useState(null);
    const [greskaVodica, setGreskaVodica] = useState("");
    const [izmijenjeniVodici, setIzmijenjeniVodici] = useState(false);
    const zakljucano = useRef(false);
    const idGreskeKapaciteta = useId();
    const spremljeniTermin = termini.find(({ id }) => id === uredivaniId);
    const zauzetaMjesta = spremljeniTermin?.kapacitet != null && spremljeniTermin.brojSlobodnihMjesta != null
        ? spremljeniTermin.kapacitet - spremljeniTermin.brojSlobodnihMjesta
        : 0;
    const minKapacitet = Math.max(1, zauzetaMjesta);
    const premaliKapacitet = obrazac.kapacitet !== "" && Number(obrazac.kapacitet) < minKapacitet;
    const porukaKapaciteta = zauzetaMjesta > 0
        ? `Kapacitet mora biti najmanje ${minKapacitet}. Zauzeta mjesta: ${zauzetaMjesta}.`
        : "Kapacitet mora biti najmanje 1.";

    const potrebanBrojVodica = Number(obrazac.potrebanBrojVodica);
    const valjanBrojVodica = obrazac.potrebanBrojVodica !== ""
        && Number.isSafeInteger(potrebanBrojVodica) && potrebanBrojVodica >= 0;
    const previseVodica = valjanBrojVodica && vodici.length > potrebanBrojVodica;
    const mozeDodatiVodica = valjanBrojVodica && vodici.length < potrebanBrojVodica;
    const dostupniVodici = (ponudeniVodici ?? [])
        .filter(({ id }) => !vodici.includes(id))
        .sort((a, b) => a.naziv.localeCompare(b.naziv, "hr"));
    const imenovaniVodici = new Map((ponudeniVodici ?? []).map(({ id, naziv }) => [id, naziv]));
    for (const vodic of spremljeniTermin?.vodici ?? []) {
        imenovaniVodici.set(vodic.id, nazivVodica(vodic));
    }
    const noviVodic = dostupniVodici.find(({ id }) => String(id) === odabraniVodic);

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

    useEffect(() => {
        if (!otvorenObrazac) return;

        const controller = new AbortController();
        setPonudeniVodici(null);
        setGreskaVodica("");
        dohvatiVodice(controller.signal, organizator).then((opcije) => {
            if (!controller.signal.aborted) setPonudeniVodici(opcije);
        }).catch((error) => {
            if (!controller.signal.aborted) setGreskaVodica(error.message);
        });
        return () => controller.abort();
    }, [otvorenObrazac, organizator, uredivaniId]);

    function promijeniPolje(event) {
        const { name, value } = event.target;

        setObrazac((prethodni) => ({
            ...prethodni,
            [name]: value,
        }));
    }

    function dodajNoviTermin() {
        setUredivaniId(null);
        setVodici([]);
        setOdabraniVodic("");
        setIzmijenjeniVodici(false);
        setObrazac({ ...prazanTermin });
        setOtvorenObrazac(true);
        setGreska("");
        setPoruka("");
    }

    function urediTermin(termin) {
        setUredivaniId(termin.id);
        setVodici(termin.vodici?.map(({ id }) => id) ?? []);
        setOdabraniVodic("");
        setIzmijenjeniVodici(false);
        setObrazac({
            ...prazanTermin,
            datumVrijeme: termin.datumVrijeme ?? "",
            mjestoPolaska: termin.mjestoPolaska ?? "",
            cijena: termin.cijena ?? "",
            kapacitet: termin.kapacitet ?? "",
            slobodnaMjesta: termin.brojSlobodnihMjesta ?? "",
            trajanjeMinuta: termin.trajanjeMinuta ?? "",
            potrebanBrojVodica: termin.potrebanBrojVodica ?? "",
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

        if (premaliKapacitet) {
            setGreska(porukaKapaciteta);
            return;
        }

        if (!valjanBrojVodica) {
            setGreska("Upiši nenegativan cijeli broj potrebnih vodiča.");
            return;
        }

        if (previseVodica) {
            setGreska("Broj odabranih vodiča veći je od potrebnog broja.");
            return;
        }

        const podaci = {
            datumVrijeme: obrazac.datumVrijeme,
            mjestoPolaska: obrazac.mjestoPolaska.trim(),
            cijena,
            kapacitet,
            trajanjeMinuta: trajanje,
            potrebanBrojVodica,
        };

        if (uredivaniId == null) podaci.izletId = izletId;
        if (uredivaniId == null || izmijenjeniVodici) podaci.vodici = vodici;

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
            setUredivaniId(spremljeni.id);

            setVodici(spremljeni.vodici?.map(({ id }) => id) ?? []);
            setIzmijenjeniVodici(false);
            setPoruka("Termin je spremljen.");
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
                                setPoruka("");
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
                                min={minKapacitet}
                                step="1"
                                name="kapacitet"
                                aria-invalid={premaliKapacitet}
                                aria-describedby={premaliKapacitet ? idGreskeKapaciteta : undefined}
                                value={obrazac.kapacitet}
                                onChange={promijeniPolje}
                            />
                            {premaliKapacitet && (
                                <small id={idGreskeKapaciteta} className="admin-greska-polja" role="status">
                                    {porukaKapaciteta}
                                </small>
                            )}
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

                        <label>
                            Potreban broj vodiča
                            <input required type="number" min="0" step="1" name="potrebanBrojVodica"
                                   className={obrazac.potrebanBrojVodica === "" ? "admin-prazan-broj-vodica" : undefined}
                                   value={obrazac.potrebanBrojVodica} onChange={promijeniPolje} />
                        </label>

                        <div className="admin-siroko-polje">
                            {greskaVodica && <p className="poruka greska" role="alert">{greskaVodica}</p>}
                            {!ponudeniVodici && !greskaVodica && <p role="status">Učitavanje vodiča...</p>}
                            <fieldset className="admin-odabir">
                                <legend>Vodiči termina</legend>
                                <p role="status">
                                    {valjanBrojVodica
                                        ? `Odabrano ${vodici.length} od ${potrebanBrojVodica} vodiča.`
                                        : "Upiši potreban broj vodiča."}
                                    {previseVodica && (
                                        <span className="admin-greska-polja"> Ukloni višak vodiča prije spremanja.</span>
                                    )}
                                </p>
                                {organizator && <p>Možeš odabrati vodiče s vlastitih postojećih termina.</p>}
                                <div className="admin-unos-stavke">
                                    <select aria-label="Odaberi vodiča" value={odabraniVodic}
                                            disabled={!mozeDodatiVodica || dostupniVodici.length === 0}
                                            onChange={(event) => setOdabraniVodic(event.target.value)}>
                                        <option value="">
                                            {dostupniVodici.length ? "Odaberi vodiča" : "Nema dostupnih vodiča"}
                                        </option>
                                        {dostupniVodici.map(({ id, naziv }) => (
                                            <option key={id} value={id}>{naziv}</option>
                                        ))}
                                    </select>
                                    <button className="admin-gumb" type="button" aria-label="Dodaj vodiča"
                                            disabled={!mozeDodatiVodica || !noviVodic} onClick={() => {
                                                setVodici([...vodici, noviVodic.id]);
                                                setOdabraniVodic("");
                                                setIzmijenjeniVodici(true);
                                            }}>+</button>
                                </div>
                                {vodici.length > 0 && (
                                    <ul className="admin-povezane-stavke">
                                        {vodici.map((id) => (
                                            <li key={id}>
                                                {imenovaniVodici.get(id) ?? `Vodič #${id}`}
                                                <button className="gumb-natrag" type="button" onClick={() => {
                                                    setVodici(vodici.filter((vodicId) => vodicId !== id));
                                                    setIzmijenjeniVodici(true);
                                                }}>Ukloni</button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </fieldset>
                        </div>

                        {organizator && uredivaniId != null && (
                            <ResursiTermina key={uredivaniId} terminId={uredivaniId} />
                        )}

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
                        .map((termin) => {
                            const vrijeme = termin.datumVrijeme ? Date.parse(termin.datumVrijeme) : NaN;
                            const datum = Number.isFinite(vrijeme) ? new Date(vrijeme) : null;
                            const upozorenje = upozorenjaTermina(termin, datum);

                            return (
                                <article className={upozorenje ? "kartica admin-termin-upozorenje" : "kartica"}
                                         key={termin.id}>
                                    <h4>
                                        {datum ? datumFormat.format(datum) : `Termin #${termin.id}`}
                                    </h4>

                                    {upozorenje && <p className="admin-termin-upozorenje-tekst">{upozorenje}</p>}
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
                                        <div>
                                            <dt>Dodijeljeni vodiči</dt>
                                            <dd>
                                                {Array.isArray(termin.vodici) && termin.potrebanBrojVodica != null
                                                    ? `Dodijeljeno ${termin.vodici.length} od ${termin.potrebanBrojVodica}`
                                                    : "Broj nije dostupan"}
                                                {termin.vodici?.length > 0 && (
                                                    <div>{termin.vodici.map(nazivVodica).join(", ")}</div>
                                                )}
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
                            );
                        })}
                </div>
            ))}
        </section>
    );
}
