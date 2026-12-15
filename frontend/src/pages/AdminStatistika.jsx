import { useEffect, useState } from "react";
import { Link } from "react-router";
import { dohvatiAdminKorisnika, dohvatiPonuduZaUpravljanje, dohvatiTermineZaUpravljanje, zahtjev } from "../services/adminIzletiApi";
import { cijenaFormat } from "../utils/formatiranje";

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

export default function AdminStatistika({ organizator = false }) {
    const [vrsta, setVrsta] = useState("izleti");
    const [rezultat, setRezultat] = useState(null);
    const izvjestaj = izvjestaji[vrsta];
    const prikaz = rezultat?.vrsta === vrsta ? rezultat : null;

    useEffect(() => {
        const kontroler = new AbortController();
        const { signal } = kontroler;

        async function ucitaj() {
            try {
                const korisnik = await dohvatiAdminKorisnika(signal);
                const uloga = organizator ? "ORGANIZATOR" : "ADMINISTRATOR";
                if (!korisnik.uloge?.includes(uloga)) {
                    throw new Error("Nemate ovlasti za ovaj pregled.");
                }
                let redci;
                if (organizator) {
                    const ponuda = await dohvatiPonuduZaUpravljanje(signal, true);
                    const vlastiti = ponuda.filter((izlet) => izlet.organizatorId === korisnik.id);
                    const stavke = vrsta === "termini"
                        ? (await Promise.all(vlastiti.map(({ id }) =>
                            dohvatiTermineZaUpravljanje(id, signal)))).flat()
                        : vlastiti;
                    redci = await Promise.all(stavke.map(({ id }) =>
                        zahtjev(`/api/statistika/${vrsta}/${id}`, { signal })));
                } else {
                    redci = await zahtjev(`/api/statistika/${vrsta}`, { signal });
                }
                if (!signal.aborted) setRezultat({ vrsta, redci });
            } catch (error) {
                if (!signal.aborted) setRezultat({ vrsta, greska: error.message });
            }
        }

        ucitaj();
        return () => kontroler.abort();
    }, [vrsta, organizator]);

    function izveziCsv() {
        const vrijednosti = [
            izvjestaj.stupci.map(([, naslov]) => naslov),
            ...prikaz.redci.map((redak) => izvjestaj.stupci.map((stupac) => prikaziVrijednost(redak, stupac))),
        ];
        const sadrzaj = vrijednosti.map((redak) => redak.map(csvPolje).join(";")).join("\r\n");
        const url = URL.createObjectURL(new Blob(["\uFEFF", sadrzaj], { type: "text/csv;charset=utf-8" }));
        const poveznica = document.createElement("a");
        poveznica.href = url;
        poveznica.download = `statistika-${vrsta}.csv`;
        document.body.append(poveznica);
        poveznica.click();
        poveznica.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    return (
        <section className="admin-izleti admin-statistika">
            <header className="statistika-zaglavlje">
                <h1>Statistika</h1>
                <p>Podaci za cijelo dostupno razdoblje</p>
            </header>
            <div className="statistika-red-alata">
                <div className="statistika-alati">
                    <label>
                        Izvještaj
                        <select value={vrsta} onChange={(event) => {
                            setRezultat(null);
                            setVrsta(event.target.value);
                        }}>
                            {Object.entries(izvjestaji).filter(([id]) => !organizator || id === "izleti" || id === "termini").map(([id, { naziv }]) => (
                                <option key={id} value={id}>{naziv}</option>
                            ))}
                        </select>
                    </label>
                    <button className="admin-gumb" type="button" onClick={izveziCsv}
                            disabled={!prikaz?.redci?.length}>Izvezi CSV</button>
                </div>
                <Link to={organizator ? "/organizator/izleti" : "/administracija/izleti"} className="gumb-natrag administracija-poveznica statistika-povratak">
                    ← Natrag na upravljanje izletima
                </Link>
            </div>

            {!prikaz && <p role="status">Učitavanje statistike…</p>}
            {prikaz?.greska && <p className="poruka greska" role="alert">{prikaz.greska}</p>}
            {prikaz?.redci?.length === 0 && <p>Nema podataka za ovaj izvještaj.</p>}
            {prikaz?.redci?.length > 0 && (
                <div className="tablica-statistike">
                    <table aria-label={izvjestaj.naziv}>
                        <thead>
                            <tr>{izvjestaj.stupci.map(([polje, naslov]) => (
                                <th key={polje} scope="col">{naslov}</th>
                            ))}</tr>
                        </thead>
                        <tbody>
                            {prikaz.redci.map((redak, indeks) => (
                                <tr key={indeks}>
                                    {izvjestaj.stupci.map((stupac) => (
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
