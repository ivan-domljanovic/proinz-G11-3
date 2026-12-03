import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import {
    dohvatiAdminKorisnika,
    dohvatiPonuduZaUpravljanje,
    dohvatiIzletZaUpravljanje,
    spremiIzlet,
    obrisiIzlet
} from "../services/adminIzletiApi"

const prazanObrazac = {
    naziv: "",
    opis: "",
    kategorijaAktivnosti: "",
    lokacija: "",
    atrakcije: [],
    dodatneUsluge: []
}

export default function AdminIzleti() {
    const [korisnik, setKorisnik] = useState(null);
    const [izleti, setIzleti] = useState([])
    const [ucitavanje, setUcitavanje] = useState(true);
    const [greska, setGreska] = useState("");
    const [poruka, setPoruka] = useState("");

    const [obrazac, setObrazac] = useState(prazanObrazac);
    const [uredivaniId, setUredivaniId] = useState(null);
    const [otvorenObrazac, setOtvorenObrazac] = useState(false);
    const [trazeniId, setTrazeniId] = useState("");
    const [radnjaUTijeku, setRadnjaUTijeku] = useState(false);

    const zakljucano = useRef(false);
    const obrazacRef = useRef(null);


    useEffect(() => {
        const controller = new AbortController();

        async function ucitaj() {
            try {
                const osoba = await dohvatiAdminKorisnika(controller.signal);
                if (controller.signal.aborted) return;
                setKorisnik(osoba);

                if (!osoba.uloge?.includes("ADMINISTRATOR")) {
                    return;
                }

                const ponuda = await dohvatiPonuduZaUpravljanje(controller.signal)

                if (!controller.signal.aborted) {
                    setIzleti(ponuda);
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setGreska(error.message);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setUcitavanje(false);
                }
            }
        }

        ucitaj();
        return () => controller.abort();
    }, []);

    function dodajUPrikaz(izlet) {
        setIzleti((prethodni) => [
            izlet,
            ...prethodni.filter((item) => item.id !== izlet.id),
        ]);
    }

    function noviIzlet() {
        setUredivaniId(null);
        setObrazac({...prazanObrazac});
        setOtvorenObrazac(true);
        setGreska("");
        setPoruka("");
    }

    function urediIzlet(izlet) {
        setUredivaniId(izlet.id);
        setObrazac({
            naziv: izlet.naziv ?? "",
            opis: izlet.opis ?? "",
            kategorijaAktivnosti: izlet.kategorijaAktivnosti ?? "",
            lokacija: izlet.lokacija ?? "",
            atrakcije: (izlet.atrakcije ?? []).map((item) => item.id),
            dodatneUsluge: (izlet.dodatneUsluge ?? []).map((item) => item.id)
        });
        setOtvorenObrazac(true);
        setGreska("");
        setPoruka("");

        obrazacRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    }

    function promijeniPolje(event) {
        const {name , value} = event.targer;
        setObrazac((prethodni) => ({
            ...prethodni,
            [name]: value,
        }))
    }

    async function spremi(event) {
        event.preventDefault();
        if (zakljucano.current) return;

        const podaci = {
            ...obrazac,
            naziv: obrazac.naziv.trim(),
            opis: obrazac.opis.trim(),
            kategorijaAktivnosti: obrazac.kategorijaAktivnosti.trim(),
            lokacija: obrazac.lokacija.trim()
        };
        if (!podaci.naziv || !podaci.opis || !podaci.kategorijaAktivnosti
            || !podaci.lokacija) {
            setGreska("Popunite sva polja.");
            return;
        }

        zakljucano.current = true;
        setRadnjaUTijeku(true);
        setGreska("");
        setPoruka("");

        try {
            const spremljeni = await spremiIzlet(uredivaniId, podaci);

            dodajUPrikaz(spremljeni);
            setPoruka(`izlet "${spremljeni.naziv}" je spremljen.`);
            setOtvorenObrazac(false);
            setUredivaniId(null);
            setObrazac({...prazanObrazac});
        } catch (error) {
            setGreska(error.message);
        } finally {
            zakljucano.current = false;
            setRadnjaUTijeku(false);
        }

    }

    async function izbrisi(izlet) {
        if (zakljucano.current) return;

        if (!window.confirm(`Obrisati izlet "${izlet.naziv}"?`)) {
            return;
        }

        zakljucano.current = true;
        setRadnjaUTijeku(true);
        setGreska("");
        setPoruka("");

        try {
            await obrisiIzlet(izlet.id);

            setIzleti((prethodni) =>
                prethodni.filter((item) => item.id !== izlet.id));

            if (uredivaniId === izlet.id) {
                setOtvorenObrazac(false);
                setUredivaniId(null);
            }

            setPoruka(`Izlet „${izlet.naziv}” je obrisan.`);
        } catch (error) {
            setGreska(error.message);
        } finally {
            zakljucano.current = false;
            setRadnjaUTijeku(false);
        }
    }

        async function ucitajPoId(event) {
            event.preventDefault();

            if (zakljucano.current) return;

            zakljucano.current = true;
            setRadnjaUTijeku(true);
            setGreska("");
            setPoruka("");

            try {
                const izlet = await dohvatiIzletZaUpravljanje(trazeniId);
                dodajUPrikaz(izlet);
                urediIzlet(izlet);
            } catch (error) {
                setGreska(error.message);
            } finally {
                zakljucano.current = false;
                setRadnjaUTijeku(false);
            }
        }

        if (ucitavanje) {
            return (
                <p className="poruka" role="status">
                    Učitavanje administracije...
                </p>
            );
        }

        if (!korisnik?.uloge?.includes("ADMINISTRATOR")) {
            return (
                <section className="poruka">
                    <h1>Administracija</h1>
                    <p role="alert">
                        {greska || "Za pristup je potrebna uloga administratora."}
                    </p>
                    <Link to="/login">Prijavi se</Link>
                </section>
            );
        }

        return (
            <section className="admin-izleti">
                <header className="naslov-ponude">
                    <div>
                        <p className="nadnaslov">ADMINISTRACIJA</p>
                        <h1>Upravljanje izletima</h1>
                    </div>

                    <button
                        type="button"
                        className="admin-gumb"
                        disabled={radnjaUTijeku}
                        onClick={noviIzlet}
                    >
                        + Dodaj izlet
                    </button>
                </header>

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

                <form className="admin-dohvat" onSubmit={ucitajPoId}>
                    <label>
                        Učitaj izlet prema ID-u
                        <input
                            required
                            type="number"
                            min="1"
                            step="1"
                            value={trazeniId}
                            onChange={(event) => setTrazeniId(event.target.value)}
                        />
                    </label>

                    <button
                        type="submit"
                        className="gumb-natrag"
                        disabled={radnjaUTijeku}
                    >
                        Učitaj
                    </button>
                </form>

                <div ref={obrazacRef}>
                    {otvorenObrazac && (
                        <form className="admin-obrazac kartica" onSubmit={spremi}>
                            <h2>
                                {uredivaniId == null
                                    ? "Novi izlet"
                                    : `Uredi izlet #${uredivaniId}`}
                            </h2>

                            <fieldset disabled={radnjaUTijeku}>
                                <label>
                                    Naziv
                                    <input
                                        required
                                        name="naziv"
                                        value={obrazac.naziv}
                                        onChange={promijeniPolje}
                                    />
                                </label>

                                <label>
                                    Opis
                                    <textarea
                                        required
                                        name="opis"
                                        rows="5"
                                        value={obrazac.opis}
                                        onChange={promijeniPolje}
                                    />
                                </label>

                                <label>
                                    Kategorija aktivnosti
                                    <input
                                        required
                                        name="kategorijaAktivnosti"
                                        placeholder="Npr. PLANINARENJE"
                                        value={obrazac.kategorijaAktivnosti}
                                        onChange={promijeniPolje}
                                    />
                                </label>

                                <label>
                                    Lokacija
                                    <input
                                        required
                                        name="lokacija"
                                        value={obrazac.lokacija}
                                        onChange={promijeniPolje}
                                    />
                                </label>

                                <div className="admin-akcije">
                                    <button className="admin-gumb" type="submit">
                                        {radnjaUTijeku ? "Spremanje..." : "Spremi"}
                                    </button>

                                    <button
                                        className="gumb-natrag"
                                        type="button"
                                        onClick={() => setOtvorenObrazac(false)}
                                    >
                                        Odustani
                                    </button>
                                </div>
                            </fieldset>
                        </form>
                    )}
                </div>

                <div className="admin-popis">
                    {izleti.map((izlet) => (
                        <article className="kartica" key={izlet.id}>
                            <span className="nadnaslov">ID {izlet.id}</span>
                            <h2>{izlet.naziv}</h2>
                            <p>{izlet.lokacija}</p>

                            <div className="admin-akcije">
                                <Link to={`/izleti/${izlet.id}`}
                                className="gumb-natrag admin-pregledaj"

                                >
                                    Pregledaj
                                </Link>

                                <button
                                    className="gumb-natrag"
                                    type="button"
                                    disabled={radnjaUTijeku}
                                    onClick={() => urediIzlet(izlet)}
                                >
                                    Uredi
                                </button>

                                <button
                                    className="admin-obrisi"
                                    type="button"
                                    disabled={radnjaUTijeku}
                                    onClick={() => izbrisi(izlet)}
                                >
                                    Obriši
                                </button>
                            </div>
                        </article>
                    ))}
                </div>
            </section>
        );

}