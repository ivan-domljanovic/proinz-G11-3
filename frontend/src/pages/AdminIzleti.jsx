import NovaTockaInteresa from "../components/NovaTockaInteresa";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import AdminTermini from "../components/AdminTermini";
import AdminOdabir from "../components/AdminOdabir";
import {
    dohvatiAdminKorisnika,
    dohvatiPonuduZaUpravljanje,
    dohvatiIzletZaUpravljanje,
    dohvatiTermineZaUpravljanje,
    dohvatiAtrakcije,
    dohvatiDodatneUsluge,
    kreirajDodatnuUslugu,
    spremiDodatneUslugeIzleta,
    spremiIzlet,
    obrisiIzlet,
    zahtjev
} from "../services/adminIzletiApi"
const API_URL = import.meta.env.VITE_API_URL ?? "";

const prazanObrazac = {
    naziv: "",
    opis: "",
    kategorijaAktivnosti: "",
    lokacija: "",
    atrakcije: [],
    dodatneUsluge: []
}

const opcijeIzleta = [
    {
        polje: "atrakcije",
        naziv: "Atrakcije",
        bezPretrage: true,
    },
    {
        polje: "dodatneUsluge",
        naziv: "Dodatne usluge",
        oznaka: "Nova dodatna usluga",
        polja: [
            { ime: "opis", oznaka: "Opis usluge", tip: "text" },
            { ime: "cijena", oznaka: "Cijena usluge (€)", tip: "number", min: 0 },
        ],
    },
];

export default function AdminIzleti({ organizator = false }) {
    const potrebnaUloga = organizator ? "ORGANIZATOR" : "ADMINISTRATOR";
    const [parametri, setParametri] = useSearchParams();
    const terminiId = parametri.get("termini");
    const [izletZaTermine, setIzletZaTermine] = useState(null);
    const [greskaTermina, setGreskaTermina] = useState("");
    const [korisnik, setKorisnik] = useState(null);
    const [izleti, setIzleti] = useState([]);
    const [izletiBezDovoljnoVodica, setIzletiBezDovoljnoVodica] = useState(new Set());
    const [ucitavanje, setUcitavanje] = useState(true);
    const [greska, setGreska] = useState("");
    const [poruka, setPoruka] = useState("");

    const [obrazac, setObrazac] = useState(prazanObrazac);
    const [odabraniIzlet, setOdabraniIzlet] = useState(null);
    const uredivaniId = odabraniIzlet?.id ?? null;
    const [otvorenObrazac, setOtvorenObrazac] = useState(false);
    const [novaTocka, setNovaTocka] = useState(false);
    const [trazeniNaziv, setTrazeniNaziv] = useState("");
    const [radnjaUTijeku, setRadnjaUTijeku] = useState(false);

    const zakljucano = useRef(false);
    const [rezultatPretrage, setRezultatPretrage] = useState(null);
    const [ponudeneOpcije, setPonudeneOpcije] = useState(null);
    const [greskaOpcija, setGreskaOpcija] = useState("");


    useEffect(() => {
        const controller = new AbortController();

        async function ucitaj() {
            try {
                const osoba = await dohvatiAdminKorisnika(controller.signal);
                if (controller.signal.aborted) return;
                setKorisnik(osoba);

                if (!osoba.uloge?.includes(potrebnaUloga)) {
                    return;
                }

                const ponuda = await dohvatiPonuduZaUpravljanje(controller.signal, true)

                if (!controller.signal.aborted) {
                    setIzleti(organizator ? ponuda.filter((izlet) => izlet.organizatorId === osoba.id) : ponuda);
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
    }, [organizator, potrebnaUloga]);

    useEffect(() => {
        if (otvorenObrazac || terminiId != null || izleti.length === 0) return;

        const controller = new AbortController();
        const provjere = izleti.map(async ({ id }) => {
            const termini = await dohvatiTermineZaUpravljanje(id, controller.signal);
            return termini.some(({ vodici, potrebanBrojVodica }) =>
                Array.isArray(vodici) && potrebanBrojVodica != null && vodici.length < potrebanBrojVodica
            ) ? id : null;
        });

        Promise.allSettled(provjere).then((rezultati) => {
            if (controller.signal.aborted) return;
            setIzletiBezDovoljnoVodica(new Set(rezultati
                .filter((rezultat) => rezultat.status === "fulfilled" && rezultat.value != null)
                .map((rezultat) => rezultat.value)));
        });

        return () => controller.abort();
    }, [izleti, otvorenObrazac, terminiId]);

    useEffect(() => {
        if (!otvorenObrazac) return;

        const controller = new AbortController();
        setPonudeneOpcije(null);
        setGreskaOpcija("");
        Promise.all([
            dohvatiAtrakcije(controller.signal),
            dohvatiDodatneUsluge(controller.signal),
        ]).then(([atrakcije, dodatneUsluge]) => {
            if (!controller.signal.aborted) setPonudeneOpcije({ atrakcije, dodatneUsluge });
        }).catch((error) => {
            if (!controller.signal.aborted) setGreskaOpcija(error.message);
        });
        return () => controller.abort();
    }, [otvorenObrazac]);

    useEffect(() => {
        if (!terminiId || !korisnik?.uloge?.includes(potrebnaUloga)) return;

        if (String(odabraniIzlet?.id) === terminiId) return;
        if (organizator && ucitavanje) return;
        if (organizator && !izleti.some(({ id }) => String(id) === terminiId)) {
            setGreskaTermina("Terminima možeš upravljati samo za svoje izlete.");
            return;
        }


        const controller = new AbortController();
        setGreskaTermina("");
        dohvatiIzletZaUpravljanje(terminiId, controller.signal).then((izlet) => {
            if (!controller.signal.aborted) setIzletZaTermine(izlet);
        }).catch((error) => {
            if (!controller.signal.aborted) setGreskaTermina(error.message);
        });
        return () => controller.abort();
    }, [terminiId, korisnik, odabraniIzlet?.id, organizator, potrebnaUloga, ucitavanje, izleti]);

    function zatvoriTermine(izlet) {
        if (izlet && odabraniIzlet?.id !== izlet.id) postaviObrazac(izlet);
        setParametri({});
    }

    function postaviObrazac(izlet) {
        setNovaTocka(false);
        setOdabraniIzlet(izlet);
        setObrazac(izlet ? {
            naziv: izlet.naziv ?? "",
            opis: izlet.opis ?? "",
            kategorijaAktivnosti: izlet.kategorijaAktivnosti ?? "",
            lokacija: izlet.lokacija ?? "",
            atrakcije: (izlet.atrakcije ?? []).map((item) => item.id),
            dodatneUsluge: (izlet.dodatneUsluge ?? []).map((item) => item.id),
        } : prazanObrazac);
        setOtvorenObrazac(true);
    }

    function noviIzlet() {
        setGreska("");
        setPoruka("");
        postaviObrazac(null);
    }

    function povratakNaPopis() {
        setOtvorenObrazac(false);
        setOdabraniIzlet(null);
        setGreska("");
        setPoruka("");
    }

    async function urediIzlet(izlet) {
        if (zakljucano.current) return;

        zakljucano.current = true;
        setRadnjaUTijeku(true);
        setGreska("");
        setPoruka("");
        try {
            postaviObrazac(await dohvatiIzletZaUpravljanje(izlet.id));
        } catch (error) {
            setGreska(error.message);
        } finally {
            zakljucano.current = false;
            setRadnjaUTijeku(false);
        }
    }

    function promijeniPolje(event) {
        const {name , value} = event.target;
        setObrazac((prethodni) => ({
            ...prethodni,
            [name]: value,
        }))
    }

    async function promijeniOpcije(polje, ids) {
        if (polje !== "dodatneUsluge" || uredivaniId == null) {
            setObrazac((prethodni) => ({ ...prethodni, [polje]: ids }));
            return;
        }

        if (zakljucano.current) throw new Error("Pričekaj da se završi spremanje.");

        zakljucano.current = true;
        setRadnjaUTijeku(true);
        try {
            await spremiDodatneUslugeIzleta(uredivaniId, ids);
            setObrazac((prethodni) => ({ ...prethodni, dodatneUsluge: ids }));
            setPoruka("Dodatne usluge su spremljene.");
        } finally {
            zakljucano.current = false;
            setRadnjaUTijeku(false);
        }
    }

    async function dodajDodatnuUslugu(podaci) {
        if (zakljucano.current) throw new Error("Pričekaj da se završi spremanje.");

        zakljucano.current = true;
        setRadnjaUTijeku(true);
        try {
            const opcija = await kreirajDodatnuUslugu(podaci);
            setPonudeneOpcije((prethodne) => ({
                ...prethodne,
                dodatneUsluge: [...prethodne.dodatneUsluge, opcija],
            }));
            return opcija;
        } finally {
            zakljucano.current = false;
            setRadnjaUTijeku(false);
        }
    }

    async function dodajTocku(podaci) {
        if (zakljucano.current) throw new Error("Pričekaj da se završi spremanje.");
        zakljucano.current = true;
        setRadnjaUTijeku(true);
        try {
            const tocka = await zahtjev(`${API_URL}/api/atrakcije`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(podaci),
            });
            setPonudeneOpcije((prethodne) => ({
                ...prethodne,
                atrakcije: [...prethodne.atrakcije, tocka],
            }));
            setObrazac((prethodni) => ({ ...prethodni, atrakcije: [...prethodni.atrakcije, tocka.id] }));
            setNovaTocka(false);
        } finally {
            zakljucano.current = false;
            setRadnjaUTijeku(false);
        }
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

            setIzleti((prethodni) => {
                if (uredivaniId == null) return [spremljeni, ...prethodni];
                return prethodni.map((izlet) => izlet.id === spremljeni.id ? spremljeni : izlet);
            });
            postaviObrazac(spremljeni);
            setPoruka(`Izlet „${spremljeni.naziv}” je spremljen.`);
        } catch (error) {
            setGreska(error.message);
        } finally {
            zakljucano.current = false;
            setRadnjaUTijeku(false);
        }

    }

    async function izbrisi(izlet) {
        if (zakljucano.current) return;

        if (!window.confirm(
            `Obrisati izlet „${izlet.naziv}” i sve njegove termine? ` +
            (organizator ? "" : "Termini se brišu redom. Ako brisanje jednog termina ne uspije, prethodno obrisani termini neće se vratiti.")
        )) {
            return;
        }

        zakljucano.current = true;
        setRadnjaUTijeku(true);
        setGreska("");
        setPoruka("");

        try {
            if (organizator) {
                await zahtjev(`${API_URL}/api/izleti/${izlet.id}`, { method: "DELETE" });
            } else {
                await obrisiIzlet(izlet.id);
            }

            setIzleti((prethodni) =>
                prethodni.filter((item) => item.id !== izlet.id));

            setPoruka(`Izlet „${izlet.naziv}” je obrisan.`);
        } catch (error) {
            setGreska(error.message);
        } finally {
            zakljucano.current = false;
            setRadnjaUTijeku(false);
        }
    }

    function pretraziPoNazivu(event) {
        event.preventDefault();
        setGreska("");
        setPoruka("");
        setRezultatPretrage(trazeniNaziv.trim().toLocaleLowerCase("hr") || null);
    }

    if (ucitavanje) {
        return (
            <p className="poruka" role="status">
                Učitavanje administracije...
            </p>
        );
    }

    if (!korisnik?.uloge?.includes(potrebnaUloga)) {
        return (
            <section className="poruka">
                <h1>{organizator ? "Moji izleti" : "Administracija"}</h1>
                <p role="alert">
                    {greska || (organizator ? "Za pristup je potrebna uloga organizatora." : "Za pristup je potrebna uloga administratora.")}
                </p>
                <Link to="/login">Prijavi se</Link>
            </section>
        );
    }

    if (terminiId) {
        const izlet = String(odabraniIzlet?.id) === terminiId
            ? odabraniIzlet
            : String(izletZaTermine?.id) === terminiId ? izletZaTermine : null;
        return (
            <section className="admin-izleti">
                <header className="naslov-ponude admin-zaglavlje">
                    <div>
                        <h1>Termini izleta</h1>
                        {izlet && <p>{izlet.naziv}</p>}
                    </div>
                    <button className="gumb-natrag" type="button" onClick={() => zatvoriTermine(izlet)}>
                        ← {izlet ? "Natrag na podatke izleta" : "Natrag na izlete"}
                    </button>
                </header>
                {greskaTermina && <p className="poruka greska" role="alert">{greskaTermina}</p>}
                {!izlet && !greskaTermina && <p role="status">Učitavanje izleta...</p>}
                {izlet && <AdminTermini key={izlet.id} izletId={izlet.id} organizator={organizator} />}
            </section>
        );
    }

    if (otvorenObrazac) {
        return (
            <section className="admin-izleti">
                <header className="naslov-ponude admin-zaglavlje">
                    <h1>{odabraniIzlet?.naziv ?? "Novi izlet"}</h1>
                    <div className="admin-akcije">
                        <button className="gumb-natrag" type="button" disabled={radnjaUTijeku}
                                onClick={povratakNaPopis}>
                            ← Natrag na izlete
                        </button>
                        {odabraniIzlet && (
                            <button className="admin-gumb" type="button" disabled={radnjaUTijeku}
                                    onClick={() => setParametri({ termini: odabraniIzlet.id })}>
                                Uredi termine
                            </button>
                        )}
                    </div>
                </header>
                {greska && <p className="poruka greska" role="alert">{greska}</p>}
                {poruka && <p className="poruka" role="status">{poruka}</p>}
                {greskaOpcija && <p className="poruka greska" role="alert">{greskaOpcija}</p>}
                {!ponudeneOpcije && !greskaOpcija && <p role="status">Učitavanje atrakcija i usluga...</p>}
                <div className="admin-izlet-uredivanje">
                    <form className="admin-obrazac kartica admin-podaci-izleta" onSubmit={spremi}>
                        <h2>
                            {uredivaniId == null ? "Podaci novog izleta" : `Podaci izleta #${uredivaniId}`}
                        </h2>

                        <fieldset className="admin-polja" disabled={radnjaUTijeku || !ponudeneOpcije}>
                            <label>
                                Naziv
                                <input
                                    required
                                    name="naziv"
                                    value={obrazac.naziv}
                                    onChange={promijeniPolje}
                                />
                            </label>

                            <label className="admin-siroko-polje">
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

                            {ponudeneOpcije && (
                                <div className="admin-siroko-polje">
                                    <button className="gumb-natrag" type="button"
                                            onClick={() => setNovaTocka((otvorena) => !otvorena)}>
                                        {novaTocka ? "Zatvori kartu" : "Nova točka interesa"}
                                    </button>
                                    {novaTocka && <NovaTockaInteresa onDodaj={dodajTocku} />}
                                </div>
                            )}
                            {opcijeIzleta.map(({ polje, naziv, oznaka, polja, bezPretrage }) => (
                                <AdminOdabir
                                    key={polje}
                                    naziv={naziv}
                                    opcije={ponudeneOpcije?.[polje] ?? []}
                                    odabrani={obrazac[polje]}
                                    onChange={(ids) => promijeniOpcije(polje, ids)}
                                    bezPretrage={bezPretrage}
                                    novaStavka={polja ? { oznaka, polja, spremi: dodajDodatnuUslugu } : undefined}
                                />
                            ))}

                            <div className="admin-akcije">
                                <button className="admin-gumb" type="submit">
                                    {radnjaUTijeku ? "Spremanje..." : "Spremi"}
                                </button>

                                <button
                                    className="gumb-natrag"
                                    type="button"
                                    onClick={povratakNaPopis}
                                >
                                    Odustani
                                </button>
                            </div>
                        </fieldset>
                    </form>
                </div>
            </section>
        );
    }

    const prikazaniIzleti = rezultatPretrage == null
        ? izleti
        : izleti.filter(({ naziv }) => naziv.toLocaleLowerCase("hr").includes(rezultatPretrage));

    return (
        <section className="admin-izleti">
            <header className="naslov-ponude admin-zaglavlje">
                <h1>{organizator ? "Moji izleti" : "Upravljanje izletima"}</h1>
                <div className="admin-izleti-zaglavlje-gumbi">
                    <Link to={organizator ? "/organizator/statistika" : "/administracija/statistika"}
                          className="gumb-natrag administracija-poveznica">
                        Statistika
                    </Link>
                    <button className="admin-gumb" type="button" disabled={radnjaUTijeku} onClick={noviIzlet}>
                        + Dodaj izlet
                    </button>
                </div>
            </header>

            {greska && <p className="poruka greska" role="alert">{greska}</p>}
            {poruka && <p className="poruka" role="status">{poruka}</p>}

            <form className="admin-dohvat" onSubmit={pretraziPoNazivu}>
                <label>
                    Pronađi izlet po nazivu
                    <input type="search" value={trazeniNaziv}
                           onChange={(event) => setTrazeniNaziv(event.target.value)} />
                </label>
                <button className="gumb-natrag" type="submit" disabled={radnjaUTijeku}>Pronađi</button>
                {rezultatPretrage != null && (
                    <button className="gumb-natrag" type="button" disabled={radnjaUTijeku}
                            onClick={() => {
                                setRezultatPretrage(null);
                                setTrazeniNaziv("");
                                setGreska("");
                            }}>
                        Prikaži sve izlete
                    </button>
                )}
            </form>

            {prikazaniIzleti.length === 0 && !greska && <p>Nema izleta za prikaz.</p>}
            <div className="admin-popis">
                {prikazaniIzleti.map((izlet) => {
                    const nedostajuVodici = izletiBezDovoljnoVodica.has(izlet.id);

                    return (
                        <article className={nedostajuVodici ? "kartica admin-termin-upozorenje" : "kartica"}
                                 key={izlet.id}>
                            <span className="nadnaslov">ID {izlet.id}</span>
                            <h2>{izlet.naziv}</h2>
                            <p>{izlet.lokacija}</p>
                            {nedostajuVodici && (
                                <p className="admin-termin-upozorenje-tekst">Nedostaju vodiči za jedan ili više termina.</p>
                            )}
                            <div className="admin-akcije">
                                <button className="gumb-natrag" type="button" disabled={radnjaUTijeku}
                                        onClick={() => urediIzlet(izlet)}>
                                    Uredi
                                </button>
                                <button className="admin-obrisi" type="button" disabled={radnjaUTijeku}
                                        onClick={() => izbrisi(izlet)}>
                                    Obriši
                                </button>
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
