import { useEffect, useState } from "react";
import { Link } from "react-router";
import { dohvatiAdminKorisnika, dohvatiPonuduZaUpravljanje, dohvatiTermineZaUpravljanje, zahtjev } from "../services/adminIzletiApi";
import { cijenaFormat, datumFormat } from "../utils/formatiranje";
const API_URL = import.meta.env.VITE_API_URL ?? "";

const brojFormat = new Intl.NumberFormat("hr-HR", { maximumFractionDigits: 2 });
const postotakFormat = new Intl.NumberFormat("hr-HR", {
    style: "percent", maximumFractionDigits: 2,
});
const cijena = (vrijednost) => cijenaFormat.format(vrijednost);
const udio = (vrijednost) => postotakFormat.format(vrijednost);
const postotak = (vrijednost) => udio(vrijednost / 100);
const broj = (vrijednost) => brojFormat.format(vrijednost);
const rezervacije = [
    ["brojRealiziranihRezervacija", "Realizirane rezervacije", broj],
    ["brojOtkazanihRezervacija", "Otkazane rezervacije", broj],
];
const promet = [["popunjenost", "Popunjenost", udio], ["prihod", "Prihod", cijena]];

const izvjestaji = {
    izleti: {
        naziv: "Izleti",
        stupci: [
            ["naziv", "Izlet"], ["kategorija", "Kategorija"], ["lokacija", "Lokacija"],
            ["prosjecnaOcjena", "Prosječna ocjena", broj], ...rezervacije, ...promet,
        ],
    },
    termini: {
        naziv: "Termini",
        stupci: [
            ["naziv", "Izlet"], ...rezervacije,
            ["prosjecnaOcjenaIzleta", "Ocjena izleta", broj],
            ["prosjecnaOcjenaVodica", "Ocjena vodiča", broj], ...promet,
        ],
    },
    "dodatne-usluge": {
        naziv: "Dodatne usluge",
        stupci: [
            ["naziv", "Usluga"], ["cijena", "Cijena", cijena],
            ["postotakRezervacijaSOdabranomUslugom", "Udio rezervacija", postotak],
            ["brojProdanih", "Broj prodanih", broj], ["prihod", "Prihod", cijena],
        ],
    },
    vodici: {
        naziv: "Vodiči",
        stupci: [
            ["ime", "Ime"], ["prezime", "Prezime"], ["prosjecnaOcjena", "Prosječna ocjena", broj],
            ["brojOdrzanihTermina", "Održani termini", broj],
        ],
    },
};

function prikaziVrijednost(redak, [polje, , formatiraj = String]) {
    const vrijednost = redak[polje];
    return vrijednost == null ? "" : formatiraj(vrijednost);
}

function csvPolje(vrijednost) {
    const tekst = /^[\s]*[=+@-]|^[\t\r\n]/.test(vrijednost) ? "'" + vrijednost : vrijednost;
    return '"' + tekst.replaceAll('"', '""') + '"';
}

async function dohvatiStatistikuTerminaIRazdoblja(korisnik, organizator, vrsta, od, doDatuma, signal) {
    const ponuda = await dohvatiPonuduZaUpravljanje(signal, true);
    const dostupniIzleti = organizator ? ponuda.filter((izlet) => izlet.organizatorId === korisnik.id) : ponuda;
    if (vrsta === "izleti" && !od && !doDatuma) {
        return Promise.all(dostupniIzleti.map(({ id }) => zahtjev(`${API_URL}/api/statistika/izleti/${id}`, { signal })));
    }

    const grupe = await Promise.all(dostupniIzleti.map(async (izlet) => {
        const termini = await dohvatiTermineZaUpravljanje(izlet.id, signal);
        const odabrani = termini.filter(({ datumVrijeme }) => {
            const datum = datumVrijeme?.slice(0, 10);
            return datum && (!od || datum >= od) && (!doDatuma || datum <= doDatuma);
        });
        const redci = await Promise.all(odabrani.map(async (termin) => ({
            ...await zahtjev(`${API_URL}/api/statistika/termini/${termin.id}`, { signal }),
            datumVrijeme: termin.datumVrijeme,
            kapacitet: termin.kapacitet,
        })));
        return { izlet, redci };
    }));

    if (vrsta === "termini") return grupe.flatMap(({ redci }) => redci);

    return grupe.filter(({ redci }) => redci.length > 0).map(({ izlet, redci }) => {
        const zbroj = (polje) => redci.reduce((ukupno, redak) => ukupno + (redak[polje] ?? 0), 0);
        const kapacitet = zbroj("kapacitet");
        const zauzeto = redci.reduce((ukupno, redak) =>
            ukupno + (redak.kapacitet ?? 0) * (redak.popunjenost ?? 0), 0);
        return {
            naziv: izlet.naziv,
            kategorija: izlet.kategorijaAktivnosti,
            lokacija: izlet.lokacija,
            brojRealiziranihRezervacija: zbroj("brojRealiziranihRezervacija"),
            brojOtkazanihRezervacija: zbroj("brojOtkazanihRezervacija"),
            popunjenost: kapacitet ? zauzeto / kapacitet : 0,
            prihod: zbroj("prihod"),
        };
    });
}

export default function AdminStatistika({ organizator = false }) {
    const [vrsta, setVrsta] = useState("izleti");
    const [rezultat, setRezultat] = useState(null);
    const [od, setOd] = useState("");
    const [doDatuma, setDoDatuma] = useState("");
    const prikaziDatume = vrsta === "izleti" || vrsta === "termini";
    const neispravanRaspon = od && doDatuma && od > doDatuma;
    const izvjestaj = izvjestaji[vrsta];
    let stupci = izvjestaj.stupci;
    if (vrsta === "termini" && (organizator || od || doDatuma)) {
        stupci = [["datumVrijeme", "Datum i vrijeme", (vrijednost) => datumFormat.format(new Date(vrijednost))], ...stupci];
    } else if (prikaziDatume && (od || doDatuma)) {
        stupci = stupci.filter(([polje]) => polje !== "prosjecnaOcjena");
    }
    const prikaz = rezultat?.vrsta === vrsta && rezultat.od === od && rezultat.doDatuma === doDatuma
        ? rezultat : null;

    useEffect(() => {
        if (neispravanRaspon) return;
        const kontroler = new AbortController();
        const { signal } = kontroler;

        async function ucitaj() {
            try {
                const korisnik = await dohvatiAdminKorisnika(signal);
                const uloga = organizator ? "ORGANIZATOR" : "ADMINISTRATOR";
                if (!korisnik.uloge?.includes(uloga)) {
                    throw new Error("Nemate ovlasti za ovaj pregled.");
                }
                const redci = organizator || (prikaziDatume && (od || doDatuma))
                    ? await dohvatiStatistikuTerminaIRazdoblja(korisnik, organizator, vrsta, od, doDatuma, signal)
                    : await zahtjev(`${API_URL}/api/statistika/${vrsta}`, { signal });
                if (!signal.aborted) setRezultat({ vrsta, od, doDatuma, redci });
            } catch (error) {
                if (!signal.aborted) setRezultat({ vrsta, od, doDatuma, greska: error.message });
            }
        }

        ucitaj();
        return () => kontroler.abort();
    }, [vrsta, organizator, od, doDatuma, neispravanRaspon, prikaziDatume]);

    function izveziCsv() {
        const vrijednosti = [
            stupci.map(([, naslov]) => naslov),
            ...prikaz.redci.map((redak) => stupci.map((stupac) => prikaziVrijednost(redak, stupac))),
        ];
        const sadrzaj = vrijednosti.map((redak) => redak.map(csvPolje).join(";")).join("\r\n");
        const url = URL.createObjectURL(new Blob(["\uFEFF", sadrzaj], { type: "text/csv;charset=utf-8" }));
        const poveznica = document.createElement("a");
        poveznica.href = url;
        poveznica.download = `statistika-${[vrsta, od, doDatuma].filter(Boolean).join("-")}.csv`;
        document.body.append(poveznica);
        poveznica.click();
        poveznica.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    return (
        <section className="admin-izleti admin-statistika">
            <header className="statistika-zaglavlje">
                <h1>Statistika</h1>
                <p>{od || doDatuma ? "Razdoblje prema datumu održavanja termina" : "Podaci za cijelo dostupno razdoblje"}</p>
            </header>
            <div className="statistika-red-alata">
                <div className="statistika-alati">
                    <label>
                        Izvještaj
                        <select value={vrsta} onChange={(event) => {
                            setRezultat(null);
                            const sljedeci = event.target.value;
                            if (sljedeci !== "izleti" && sljedeci !== "termini") {
                                setOd("");
                                setDoDatuma("");
                            }
                            setVrsta(sljedeci);
                        }}>
                            {Object.entries(izvjestaji).filter(([id]) => !organizator || id === "izleti" || id === "termini").map(([id, { naziv }]) => (
                                <option key={id} value={id}>{naziv}</option>
                            ))}
                        </select>
                    </label>
                    {prikaziDatume && (
                        <>
                            <label>Od datuma
                                <input type="date" value={od} onChange={(event) => {
                                    setRezultat(null);
                                    setOd(event.target.value);
                                }} />
                            </label>
                            <label>Do datuma
                                <input type="date" value={doDatuma} onChange={(event) => {
                                    setRezultat(null);
                                    setDoDatuma(event.target.value);
                                }} />
                            </label>
                        </>
                    )}
                    <button className="admin-gumb" type="button" onClick={izveziCsv}
                            disabled={!prikaz?.redci?.length}>Izvezi CSV</button>
                </div>
                <Link to={organizator ? "/organizator/izleti" : "/administracija/izleti"} className="gumb-natrag administracija-poveznica statistika-povratak">
                    ← Natrag na upravljanje izletima
                </Link>
            </div>

            {neispravanRaspon && <p className="poruka greska" role="alert">Završni datum mora biti na ili nakon početnog.</p>}
            {!prikaz && !neispravanRaspon && <p role="status">Učitavanje statistike…</p>}
            {prikaz?.greska && <p className="poruka greska" role="alert">{prikaz.greska}</p>}
            {prikaz?.redci?.length === 0 && <p>Nema podataka za ovaj izvještaj.</p>}
            {prikaz?.redci?.length > 0 && (
                <div className="tablica-statistike">
                    <table aria-label={izvjestaj.naziv}>
                        <thead>
                            <tr>{stupci.map(([polje, naslov]) => (
                                <th key={polje} scope="col">{naslov}</th>
                            ))}</tr>
                        </thead>
                        <tbody>
                            {prikaz.redci.map((redak, indeks) => (
                                <tr key={indeks}>
                                    {stupci.map((stupac) => (
                                        <td key={stupac[0]}>
                                            <span className="statistika-oznaka" aria-hidden="true">{stupac[1]}</span>
                                            {prikaziVrijednost(redak, stupac) || "—"}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
