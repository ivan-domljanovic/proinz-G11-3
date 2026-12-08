import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../styles/karta-izleta.css";

const ikonaIzleta = L.divIcon({
    className: "oznaka-izleta",
    iconSize: [24, 24],
    iconAnchor: [12, 12],
});

function imaKoordinate({ latitude, longitude }) {
    return Number.isFinite(latitude) && Math.abs(latitude) <= 90
        && Number.isFinite(longitude) && Math.abs(longitude) <= 180;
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
    const spremnik = useRef(null);
    const kartaRef = useRef(null);
    const [odabir, setOdabir] = useState(null);
    const { lokacije, bezKoordinata } = useMemo(() => grupirajIzlete(izleti), [izleti]);
    const aktivniOdabir = odabir?.lokacije === lokacije ? odabir : null;

    useEffect(() => {
        if (!spremnik.current) return;

        const karta = L.map(spremnik.current, { scrollWheelZoom: false });
        kartaRef.current = karta;
        karta.on("click", () => setOdabir(null));
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(karta);

        for (const lokacija of lokacije.values()) {
            const nazivi = lokacija.izleti.map((izlet) => izlet.naziv).join(", ");
            L.marker(lokacija.koordinate, { icon: ikonaIzleta, title: nazivi })
                .addTo(karta)
                .on("click", () => {
                    const sadrzaj = document.createElement("div");
                    L.DomEvent.disableClickPropagation(sadrzaj);
                    L.DomEvent.disableScrollPropagation(sadrzaj);
                    setOdabir({ lokacije, lokacija, sadrzaj });
                });
        }

        const granice = L.latLngBounds(Array.from(lokacije.values(), ({ koordinate }) => koordinate));
        karta.fitBounds(granice, { padding: [32, 32], maxZoom: 13 });

        return () => {
            kartaRef.current = null;
            karta.remove();
        };
    }, [lokacije]);

    useLayoutEffect(() => {
        if (!aktivniOdabir) return;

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
        if (pomakX || pomakY) karta.panBy([pomakX, pomakY], { animate: false });

        return () => kartica.remove();
    }, [aktivniOdabir]);

    return (
        <div className="karta-izleta">
            {lokacije.size > 0 && (
                <div className="karta-izleta-prikaz" ref={spremnik} role="region" aria-label="Karta dostupnih izleta" />
            )}
            {aktivniOdabir && createPortal(
                <ul className="karta-izleta-kartice">
                    {aktivniOdabir.lokacija.izleti.map((izlet) => (
                        <li key={izlet.id}>
                            <strong>{izlet.naziv}</strong>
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
