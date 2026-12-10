import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router";
import L from "leaflet";
import { dohvatiIzlet } from "../services/izletiApi.js";
import { dohvatiRezervacije } from "../services/rezervacijeApi.js";
import "leaflet/dist/leaflet.css";
import "../styles/karta-izleta.css";

const ikonaIzleta = L.divIcon({
    className: "oznaka-izleta",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
});

const ikonaKorisnika = L.divIcon({
    className: "oznaka-korisnika",
    iconSize: [18, 18],
    iconAnchor: [9, 9],
});

const ikonaAtrakcije = L.divIcon({
    className: "oznaka-atrakcije",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
});

const greskeLokacije = {
    1: "Dopusti pristup lokaciji u postavkama preglednika pa pokušaj ponovno.",
    2: "Trenutačno nije moguće odrediti tvoju lokaciju.",
    3: "Dohvat lokacije je predugo trajao. Pokušaj ponovno.",
};

const formatUdaljenosti = new Intl.NumberFormat("hr-HR", { maximumFractionDigits: 1 });
const trajanjeAnimacijeAtrakcija = 1.3;
const udaljenostZaObavijest = 300;
const udaljenostZaPonovnuObavijest = udaljenostZaObavijest + 15;

function prikaziUdaljenost(polozaj, odrediste) {
    const metri = Math.round(L.latLng(polozaj).distanceTo(odrediste));
    return metri < 1000 ? `${metri} m` : `${formatUdaljenosti.format(metri / 1000)} km`;
}

function imaKoordinate({ latitude, longitude }) {
    return Number.isFinite(latitude) && Math.abs(latitude) <= 90
        && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
}

function sadrzajAtrakcija(atrakcije, polozaj) {
    const sadrzaj = document.createElement("div");
    sadrzaj.className = "karta-atrakcije-prozor";
    for (const atrakcija of atrakcije) {
        const redak = document.createElement("section");
        const naslov = document.createElement("strong");
        naslov.textContent = atrakcija.naziv;
        redak.append(naslov);

        if (atrakcija.opis) {
            const opis = document.createElement("p");
            opis.textContent = atrakcija.opis;
            redak.append(opis);
        }
        if (polozaj) {
            const udaljenost = document.createElement("p");
            udaljenost.textContent = `Zračna udaljenost: ${prikaziUdaljenost(polozaj, [atrakcija.latitude, atrakcija.longitude])}`;
            redak.append(udaljenost);
        }
        sadrzaj.append(redak);
    }
    return sadrzaj;
}

function grupirajIzlete(izleti) {
    const lokacije = new Map();
    const bezKoordinata = [];

    for (const izlet of izleti) {
        const atrakcija = izlet.atrakcije?.find(imaKoordinate);
        if (!atrakcija) {
            bezKoordinata.push(izlet);
            continue;
        }

        const koordinate = [atrakcija.latitude, atrakcija.longitude];
        const kljuc = koordinate.join(",");
        if (!lokacije.has(kljuc)) {
            lokacije.set(kljuc, { koordinate, izleti: [] });
        }
        lokacije.get(kljuc).izleti.push(izlet);
    }

    return { lokacije, bezKoordinata };
}

export default function KartaIzleta({ izleti }) {
    const { key: kljucStranice } = useLocation();
    const spremnik = useRef(null);
    const kartaRef = useRef(null);
    const oznakeIzletaRef = useRef([]);
    const [rezervacijeKorisnika, setRezervacijeKorisnika] = useState(null);
    const [terminiDetalja, setTermineDetalja] = useState(() => new Map());
    const [kljucPrikazaRezervacija, setKljucPrikazaRezervacija] = useState(null);
    const [provjeraNijeUspjela, setProvjeraNijeUspjela] = useState(false);
    const [odabir, setOdabir] = useState(null);
    const [polozaj, setPolozaj] = useState(null);
    const [obavijestiUkljucene, setObavijestiUkljucene] = useState(false);
    const [porukaObavijesti, setPorukuObavijesti] = useState("");
    const [obavijestOAtrakcijama, setObavijestOAtrakcijama] = useState([]);
    const bliskeAtrakcije = useRef(new Set());
    const zadnjaPracenaLokacija = useRef(null);
    const cekaPracenuLokaciju = useRef(false);
    const [traziPolozaj, setTraziPolozaj] = useState(false);
    const [porukaLokacije, setPorukuLokacije] = useState("");
    const prijavljen = rezervacijeKorisnika?.kljucStranice === kljucStranice;
    const samoRezervirani = prijavljen && kljucPrikazaRezervacija === kljucStranice;
    const rezerviraniTermini = useMemo(() => {
        const termini = new Set();
        if (rezervacijeKorisnika?.kljucStranice !== kljucStranice) return termini;

        const sada = Date.now();
        for (const rezervacija of rezervacijeKorisnika.podaci) {
            const termin = rezervacija.termin;
            if (rezervacija.status === "POTVRDENO" && termin?.id != null && Date.parse(termin.datumVrijeme) >= sada) {
                termini.add(termin.id);
            }
        }
        return termini;
    }, [kljucStranice, rezervacijeKorisnika]);
    const { rezerviraniIzleti, izletiZaProvjeru } = useMemo(() => {
        const rezerviraniIzleti = new Set();
        if (rezerviraniTermini.size === 0) return { rezerviraniIzleti, izletiZaProvjeru: [] };

        const pronadeniTermini = new Set();
        const izletiZaProvjeru = [];
        for (const izlet of izleti) {
            const poznatiTermini = [...(izlet.termini ?? []), ...(terminiDetalja.get(izlet.id) ?? [])];
            for (const termin of poznatiTermini) {
                if (!rezerviraniTermini.has(termin.id)) continue;
                rezerviraniIzleti.add(izlet.id);
                pronadeniTermini.add(termin.id);
            }
            if (!terminiDetalja.has(izlet.id)) izletiZaProvjeru.push(izlet.id);
        }
        return {
            rezerviraniIzleti,
            izletiZaProvjeru: pronadeniTermini.size < rezerviraniTermini.size ? izletiZaProvjeru : [],
        };
    }, [izleti, rezerviraniTermini, terminiDetalja]);
    const prikazaniIzleti = useMemo(() => samoRezervirani
        ? izleti.filter((izlet) => rezerviraniIzleti.has(izlet.id))
        : izleti, [izleti, rezerviraniIzleti, samoRezervirani]);
    const atrakcijeZaObavijesti = useMemo(() => {
        const atrakcije = new Map();
        for (const izlet of prikazaniIzleti) {
            for (const atrakcija of izlet.atrakcije ?? []) {
                if (imaKoordinate(atrakcija)) atrakcije.set(atrakcija.id, atrakcija);
            }
        }
        return atrakcije;
    }, [prikazaniIzleti]);
    const sviIzletiNaKarti = useMemo(() => grupirajIzlete(izleti), [izleti]);
    const { lokacije, bezKoordinata } = useMemo(() => samoRezervirani
        ? grupirajIzlete(prikazaniIzleti)
        : sviIzletiNaKarti, [prikazaniIzleti, samoRezervirani, sviIzletiNaKarti]);
    const aktivniOdabir = odabir?.lokacije === lokacije ? odabir : null;
    const izletAtrakcija = aktivniOdabir?.izletAtrakcija;
    const udaljenost = aktivniOdabir && polozaj
        ? prikaziUdaljenost(polozaj, aktivniOdabir.lokacija.koordinate)
        : null;

    useEffect(() => {
        setRezervacijeKorisnika(null);

        const controller = new AbortController();
        // Odjava u zaglavlju zamjenjuje trenutni unos rute novim.
        dohvatiRezervacije(controller.signal).then((podaci) => {
            if (!controller.signal.aborted) setRezervacijeKorisnika({ kljucStranice, podaci });
        }).catch(() => {
            // Javni prikaz karte ostaje dostupan kad se rezervacije ne mogu dohvatiti.
        });
        return () => controller.abort();
    }, [kljucStranice]);

    useEffect(() => {
        if (izletiZaProvjeru.length === 0) return;

        const controller = new AbortController();
        setProvjeraNijeUspjela(false);
        // Ponuda može izostaviti popunjene termine ili termine izvan odabranog filtra.
        Promise.allSettled(izletiZaProvjeru.map((id) => dohvatiIzlet(id, controller.signal)))
            .then((odgovori) => {
                if (controller.signal.aborted) return;
                const detalji = odgovori.flatMap((odgovor) => odgovor.status === "fulfilled"
                    ? [[odgovor.value.id, odgovor.value.termini ?? []]]
                    : []);
                setProvjeraNijeUspjela(detalji.length < odgovori.length);
                if (detalji.length > 0) setTermineDetalja((prethodni) => new Map([...prethodni, ...detalji]));
            });
        return () => controller.abort();
    }, [izletiZaProvjeru]);

    useEffect(() => {
        const karta = L.map(spremnik.current, { scrollWheelZoom: false });
        kartaRef.current = karta;
        karta.on("click", () => setOdabir(null));
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(karta);

        return () => {
            kartaRef.current = null;
            karta.remove();
        };
    }, []);

    useEffect(() => {
        const karta = kartaRef.current;
        const granice = L.latLngBounds(Array.from(sviIzletiNaKarti.lokacije.values(), ({ koordinate }) => koordinate));
        if (granice.isValid()) {
            karta.fitBounds(granice, { padding: [32, 32], maxZoom: 13 });
        } else {
            karta.setView([45.1, 15.2], 7);
        }
    }, [sviIzletiNaKarti]);

    useEffect(() => {
        const slojIzleta = L.layerGroup().addTo(kartaRef.current);
        for (const lokacija of lokacije.values()) {
            const nazivi = lokacija.izleti.map((izlet) => izlet.naziv).join(", ");
            const oznaka = L.marker(lokacija.koordinate, { icon: ikonaIzleta, title: nazivi })
                .addTo(slojIzleta)
                .on("click", () => {
                    const sadrzaj = document.createElement("div");
                    L.DomEvent.disableClickPropagation(sadrzaj);
                    L.DomEvent.disableScrollPropagation(sadrzaj);
                    setOdabir({ lokacije, lokacija, sadrzaj });
                });
            oznakeIzletaRef.current.push({ oznaka, lokacija, nazivi });
        }

        return () => {
            oznakeIzletaRef.current = [];
            slojIzleta.remove();
        };
    }, [lokacije]);

    useEffect(() => {
        for (const { oznaka, lokacija, nazivi } of oznakeIzletaRef.current) {
            const rezervirano = lokacija.izleti.some((izlet) => rezerviraniIzleti.has(izlet.id));
            const element = oznaka.getElement();
            element.classList.toggle("oznaka-izleta-rezervirana", rezervirano);
            element.setAttribute("aria-label", rezervirano ? `${nazivi} · rezervirani izleti` : nazivi);
        }
    }, [lokacije, rezerviraniIzleti]);

    useEffect(() => {
        if (!polozaj) return;

        const oznaka = L.marker(polozaj, {
            icon: ikonaKorisnika,
            title: "Tvoja lokacija",
            keyboard: false,
            zIndexOffset: -100,
        }).addTo(kartaRef.current);
        return () => oznaka.remove();
    }, [polozaj]);

    const prikaziPolozaj = useCallback((koordinate) => {
        const karta = kartaRef.current;
        if (!karta) return;

        cekaPracenuLokaciju.current = false;
        setPolozaj(koordinate);
        setOdabir(null);
        karta.panTo(koordinate);
        setTraziPolozaj(false);
        setPorukuLokacije("Tvoja lokacija označena je plavom točkom.");
    }, []);

    useEffect(() => {
        if (!obavijestiUkljucene) return;

        const geolokacija = navigator.geolocation;
        const bliske = bliskeAtrakcije.current;
        for (const id of bliske) {
            if (!atrakcijeZaObavijesti.has(id)) bliske.delete(id);
        }

        let aktivno = true;
        const pracenje = geolokacija.watchPosition(({ coords }) => {
            if (!aktivno || document.hidden) return;
            const koordinate = [coords.latitude, coords.longitude];
            zadnjaPracenaLokacija.current = koordinate;
            if (cekaPracenuLokaciju.current) prikaziPolozaj(koordinate);

            if (coords.accuracy > udaljenostZaObavijest) {
                setPorukuObavijesti("Čekanje preciznije lokacije…");
                return;
            }

            setPorukuObavijesti("");
            const lokacija = L.latLng(koordinate);
            const nove = [];
            for (const [id, atrakcija] of atrakcijeZaObavijesti) {
                const udaljenost = lokacija.distanceTo([atrakcija.latitude, atrakcija.longitude]);
                if (udaljenost > udaljenostZaPonovnuObavijest) {
                    bliske.delete(id);
                } else if (udaljenost <= udaljenostZaObavijest && !bliske.has(id)) {
                    bliske.add(id);
                    nove.push(atrakcija.naziv);
                }
            }
            if (nove.length > 0) setObavijestOAtrakcijama(nove);
        }, ({ code }) => {
            if (!aktivno) return;
            const poruka = greskeLokacije[code] ?? "Dohvat lokacije nije uspio.";
            setPorukuObavijesti(poruka);
            if (cekaPracenuLokaciju.current) {
                cekaPracenuLokaciju.current = false;
                setTraziPolozaj(false);
                setPorukuLokacije(poruka);
            }
            if (code === 1) setObavijestiUkljucene(false);
        }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });

        return () => {
            aktivno = false;
            geolokacija.clearWatch(pracenje);
        };
    }, [atrakcijeZaObavijesti, obavijestiUkljucene, prikaziPolozaj]);

    function promijeniObavijesti(ukljucene) {
        if (ukljucene && !navigator.geolocation) {
            setPorukuObavijesti("Lokacija nije dostupna u ovom pregledniku ili na ovoj adresi.");
            return;
        }
        bliskeAtrakcije.current.clear();
        zadnjaPracenaLokacija.current = null;
        if (cekaPracenuLokaciju.current) {
            cekaPracenuLokaciju.current = false;
            setTraziPolozaj(false);
            setPorukuLokacije("");
        }
        setObavijestOAtrakcijama([]);
        setPorukuObavijesti(ukljucene ? "Dohvaćanje lokacije…" : "");
        setObavijestiUkljucene(ukljucene);
    }

    useEffect(() => {
        if (!izletAtrakcija) return;

        const karta = kartaRef.current;
        const { lokacija, prethodniPrikaz } = aktivniOdabir;
        const slojAtrakcija = L.layerGroup();
        const atrakcijePoLokaciji = new Map();
        for (const atrakcija of izletAtrakcija.atrakcije ?? []) {
            if (!imaKoordinate(atrakcija)) continue;

            const koordinate = [atrakcija.latitude, atrakcija.longitude];
            const kljuc = koordinate.join(",");
            if (!atrakcijePoLokaciji.has(kljuc)) {
                atrakcijePoLokaciji.set(kljuc, { koordinate, atrakcije: [] });
            }
            atrakcijePoLokaciji.get(kljuc).atrakcije.push(atrakcija);
        }

        const oznake = [];
        for (const { koordinate, atrakcije } of atrakcijePoLokaciji.values()) {
            const nazivi = atrakcije.map((atrakcija) => atrakcija.naziv).join(", ");
            const oznaka = L.marker(koordinate, { icon: ikonaAtrakcije, title: nazivi, zIndexOffset: 100 })
                .addTo(slojAtrakcija)
                .bindPopup(() => sadrzajAtrakcija(atrakcije, polozaj), { autoPan: false, maxHeight: 150 });
            const crta = L.polyline([], { color: "#975023", weight: 1.5, interactive: false }).addTo(slojAtrakcija);
            oznake.push({ koordinate, oznaka, crta });
        }

        function rasporediOznake() {
            const srediste = karta.project(lokacija.koordinate);
            const razmak = 32;
            for (const { koordinate, oznaka, crta } of oznake) {
                const pomak = karta.project(koordinate).subtract(srediste);
                const udaljenost = Math.hypot(pomak.x, pomak.y);
                if (udaljenost >= razmak) {
                    oznaka.setLatLng(koordinate);
                    crta.setLatLngs([]);
                    continue;
                }

                const odmak = udaljenost > 0 ? pomak.multiplyBy(razmak / udaljenost) : L.point(razmak, 0);
                const prikazanaTocka = karta.unproject(srediste.add(odmak));
                oznaka.setLatLng(prikazanaTocka);
                crta.setLatLngs([koordinate, prikazanaTocka]);
            }
        }

        function prikaziOznake() {
            rasporediOznake();
            slojAtrakcija.addTo(karta);
            karta.on("zoomend", rasporediOznake);
        }

        const granice = L.latLngBounds(oznake.map(({ koordinate }) => koordinate));
        const padding = L.point(48, 48);
        const maxZoom = 16;
        const ciljniZum = Math.min(karta.getBoundsZoom(granice, false, padding.multiplyBy(2)), maxZoom);
        const omogucenaAnimacija = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const animiraj = karta.getZoom() !== ciljniZum && omogucenaAnimacija;

        function vratiPrikaz() {
            karta.off("moveend", prikaziOznake);
            slojAtrakcija.remove();

            const { srediste, zum } = prethodniPrikaz;
            if (karta.getZoom() === zum && karta.getCenter().equals(srediste)) {
                karta.stop();
                return;
            }
            karta.flyTo(srediste, zum, { duration: trajanjeAnimacijeAtrakcija, animate: omogucenaAnimacija });
        }

        karta.on("click", vratiPrikaz);

        if (animiraj) {
            karta.once("moveend", prikaziOznake);
            karta.flyToBounds(granice, { padding, maxZoom, duration: trajanjeAnimacijeAtrakcija });
        } else {
            karta.fitBounds(granice, { padding, maxZoom, animate: false });
            prikaziOznake();
        }

        return () => {
            karta.off("click", vratiPrikaz);
            karta.off("moveend", prikaziOznake);
            karta.off("zoomend", rasporediOznake);
            karta.closePopup();
            slojAtrakcija.remove();
        };
    }, [aktivniOdabir, izletAtrakcija, polozaj]);

    function prikaziMojuLokaciju() {
        if (!navigator.geolocation) {
            setPorukuLokacije("Lokacija nije dostupna u ovom pregledniku ili na ovoj adresi.");
            return;
        }

        setTraziPolozaj(true);
        setPorukuLokacije("Dohvaćanje lokacije…");
        if (obavijestiUkljucene) {
            if (zadnjaPracenaLokacija.current) prikaziPolozaj(zadnjaPracenaLokacija.current);
            else cekaPracenuLokaciju.current = true;
            return;
        }

        navigator.geolocation.getCurrentPosition(
            ({ coords }) => prikaziPolozaj([coords.latitude, coords.longitude]),
            ({ code }) => {
                if (!kartaRef.current) return;

                setTraziPolozaj(false);
                setPorukuLokacije(greskeLokacije[code] ?? "Dohvat lokacije nije uspio.");
            },
            { timeout: 10000, maximumAge: 0 }
        );
    }

    useLayoutEffect(() => {
        if (!aktivniOdabir || izletAtrakcija) return;

        const karta = kartaRef.current;
        const { lokacija, sadrzaj } = aktivniOdabir;
        const kartica = L.tooltip({
            direction: "bottom",
            offset: [0, 9],
            opacity: 1,
            interactive: true,
            permanent: true,
            className: "karta-izleta-prozor",
        }).setLatLng(lokacija.koordinate).setContent(sadrzaj).addTo(karta);

        const element = kartica.getElement();
        element.setAttribute("role", "group");
        element.setAttribute("aria-label", "Izleti na odabranoj lokaciji");

        const prikaz = karta.getContainer().getBoundingClientRect();
        const rubovi = element.getBoundingClientRect();
        const razmak = 10;
        const pomakX = Math.max(0, rubovi.right - prikaz.right + razmak)
            + Math.min(0, rubovi.left - prikaz.left - razmak);
        const pomakY = Math.max(0, rubovi.bottom - prikaz.bottom + razmak);
        if (pomakX || pomakY) {
            karta.panBy([pomakX, pomakY], {
                animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
                duration: 0.8,
            });
        }

        return () => kartica.remove();
    }, [aktivniOdabir, izletAtrakcija, rezerviraniIzleti]);

    function filtrirajRezervirane(prikaziSamoRezervirane) {
        setOdabir(null);
        setKljucPrikazaRezervacija(prikaziSamoRezervirane ? kljucStranice : null);
    }

    return (
        <div className="karta-izleta">
            <div className="karta-izleta-lokacija">
                <button type="button" onClick={prikaziMojuLokaciju} disabled={traziPolozaj}>
                    Prikaži moju lokaciju
                </button>
                <span role="status">{porukaLokacije}</span>
            </div>
            <label className="karta-izleta-pracenje">
                <input type="checkbox" checked={obavijestiUkljucene}
                    onChange={(event) => promijeniObavijesti(event.target.checked)} />
                Obavijesti me o atrakcijama unutar {udaljenostZaObavijest} m
            </label>
            <div className="karta-izleta-obavijesti" role="status">
                {porukaObavijesti && <p>{porukaObavijesti}</p>}
                {obavijestOAtrakcijama.length > 0 && (
                    <div className="karta-izleta-obavijest">
                        <span className="oznaka-atrakcije" aria-hidden="true" />
                        <div>
                            <strong>{obavijestOAtrakcijama.join(", ")}</strong>
                            <p>Unutar {udaljenostZaObavijest} m od tebe</p>
                        </div>
                        <button type="button" aria-label="Zatvori obavijest"
                            onClick={() => setObavijestOAtrakcijama([])}>
                            <span aria-hidden="true">×</span>
                        </button>
                    </div>
                )}
            </div>
            <div className="karta-izleta-prikaz" ref={spremnik} role="region" aria-label="Karta dostupnih izleta" />
            {prijavljen && (
                <div className="odabir-prikaza" role="group" aria-label="Filtriraj izlete na karti">
                    <button type="button" aria-pressed={!samoRezervirani} onClick={() => filtrirajRezervirane(false)}>
                        Svi izleti
                    </button>
                    <button type="button" aria-pressed={samoRezervirani} onClick={() => filtrirajRezervirane(true)}>
                        Samo rezervirani
                    </button>
                </div>
            )}
            {samoRezervirani && prikazaniIzleti.length === 0 && (
                <p className="karta-izleta-prazna" role="status">
                    {izletiZaProvjeru.length === 0 ? "Nema rezerviranih izleta među rezultatima."
                        : provjeraNijeUspjela ? "Provjera rezerviranih izleta nije uspjela."
                            : "Provjera rezerviranih izleta…"}
                </p>
            )}
            {aktivniOdabir && !izletAtrakcija && createPortal(
                <ul className="karta-izleta-kartice">
                    {aktivniOdabir.lokacija.izleti.map((izlet) => (
                        <li key={izlet.id}>
                            <strong>{izlet.naziv}</strong>
                            {rezerviraniIzleti.has(izlet.id) && (
                                <span className="karta-izleta-rezervirano">Rezervirano</span>
                            )}
                            {udaljenost && (
                                <span className="karta-izleta-udaljenost">
                                    Zračna udaljenost: {udaljenost}
                                </span>
                            )}
                            {izlet.atrakcije?.some(imaKoordinate) && (
                                <button type="button" className="karta-izleta-atrakcija"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        const karta = kartaRef.current;
                                        setOdabir({
                                            ...aktivniOdabir,
                                            izletAtrakcija: izlet,
                                            prethodniPrikaz: { srediste: karta.getCenter(), zum: karta.getZoom() },
                                        });
                                    }}>
                                    Prikaži atrakcije
                                </button>
                            )}
                            <Link to={`/izleti/${izlet.id}`} aria-label={`Pogledaj detalje: ${izlet.naziv}`}>
                                Pogledaj detalje
                            </Link>
                        </li>
                    ))}
                </ul>,
                aktivniOdabir.sadrzaj
            )}
            {bezKoordinata.length > 0 && (
                <div className="karta-izleta-odabir">
                    <p>Dostupni izleti bez lokacije na karti</p>
                    <ul>
                        {bezKoordinata.map((izlet) => (
                            <li key={izlet.id}>{izlet.naziv}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}
